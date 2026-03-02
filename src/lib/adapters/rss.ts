import { Article, Category } from "@/types/article";
import { BaseAdapter, FetchOptions } from "./base";
import Parser from "rss-parser";

interface RSSFeedConfig {
  name: string;
  url: string;
  sourceUrl: string;
  category: Category;
}

const RSS_FEEDS: RSSFeedConfig[] = [
  // Reuters
  {
    name: "Reuters",
    url: "https://feeds.reuters.com/reuters/topNews",
    sourceUrl: "https://reuters.com",
    category: "world",
  },
  {
    name: "Reuters",
    url: "https://feeds.reuters.com/reuters/technologyNews",
    sourceUrl: "https://reuters.com",
    category: "tech",
  },
  {
    name: "Reuters",
    url: "https://feeds.reuters.com/reuters/businessNews",
    sourceUrl: "https://reuters.com",
    category: "business",
  },
  // BBC
  {
    name: "BBC News",
    url: "http://feeds.bbci.co.uk/news/world/rss.xml",
    sourceUrl: "https://bbc.com",
    category: "world",
  },
  {
    name: "BBC News",
    url: "http://feeds.bbci.co.uk/news/technology/rss.xml",
    sourceUrl: "https://bbc.com",
    category: "tech",
  },
  {
    name: "BBC News",
    url: "http://feeds.bbci.co.uk/news/business/rss.xml",
    sourceUrl: "https://bbc.com",
    category: "business",
  },
  {
    name: "BBC News",
    url: "http://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
    sourceUrl: "https://bbc.com",
    category: "science",
  },
  {
    name: "BBC News",
    url: "http://feeds.bbci.co.uk/sport/rss.xml",
    sourceUrl: "https://bbc.com",
    category: "sports",
  },
  // TechCrunch
  {
    name: "TechCrunch",
    url: "https://techcrunch.com/feed/",
    sourceUrl: "https://techcrunch.com",
    category: "tech",
  },
  {
    name: "TechCrunch",
    url: "https://techcrunch.com/category/startups/feed/",
    sourceUrl: "https://techcrunch.com",
    category: "tech",
  },
  // The Guardian
  {
    name: "The Guardian",
    url: "https://www.theguardian.com/world/rss",
    sourceUrl: "https://theguardian.com",
    category: "world",
  },
  {
    name: "The Guardian",
    url: "https://www.theguardian.com/technology/rss",
    sourceUrl: "https://theguardian.com",
    category: "tech",
  },
  {
    name: "The Guardian",
    url: "https://www.theguardian.com/politics/rss",
    sourceUrl: "https://theguardian.com",
    category: "politics",
  },
  {
    name: "The Guardian",
    url: "https://www.theguardian.com/science/rss",
    sourceUrl: "https://theguardian.com",
    category: "science",
  },
  // Wired
  {
    name: "Wired",
    url: "https://www.wired.com/feed/rss",
    sourceUrl: "https://wired.com",
    category: "tech",
  },
  // Ars Technica
  {
    name: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/index",
    sourceUrl: "https://arstechnica.com",
    category: "tech",
  },
  // AP News (limited RSS)
  {
    name: "AP News",
    url: "https://feeds.apnews.com/rss/apf-topnews",
    sourceUrl: "https://apnews.com",
    category: "world",
  },
  {
    name: "AP News",
    url: "https://feeds.apnews.com/rss/apf-business",
    sourceUrl: "https://apnews.com",
    category: "business",
  },
  {
    name: "AP News",
    url: "https://feeds.apnews.com/rss/apf-Sports",
    sourceUrl: "https://apnews.com",
    category: "sports",
  },
  {
    name: "AP News",
    url: "https://feeds.apnews.com/rss/apf-science",
    sourceUrl: "https://apnews.com",
    category: "science",
  },
  {
    name: "AP News",
    url: "https://feeds.apnews.com/rss/apf-politics",
    sourceUrl: "https://apnews.com",
    category: "politics",
  },
];

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (compatible; NewsAggregator/1.0; +https://newsaggregator.local)",
  },
});

export class RSSAdapter extends BaseAdapter {
  name = "RSS";
  sourceUrl = "";

  async fetch(options: FetchOptions = {}): Promise<Article[]> {
    const results: Article[] = [];
    const feeds = options.category
      ? RSS_FEEDS.filter((f) => f.category === options.category)
      : RSS_FEEDS;

    const fetchPromises = feeds.map(async (feed) => {
      try {
        const feedData = await parser.parseURL(feed.url);
        const items = (feedData.items ?? []).slice(0, options.maxResults ?? 20);
        for (const item of items) {
          if (!item.title || !item.link) continue;
          const imageUrl = this.extractImage(item);
          const published = item.pubDate || item.isoDate;
          results.push({
            id: "",
            title: item.title.trim(),
            description: this.truncate(
              item.contentSnippet ?? item.content ?? item.summary ?? null,
              300
            ),
            content: this.truncate(item.content ?? item["content:encoded"] ?? null, 1000),
            url: item.link,
            imageUrl,
            source: feed.name,
            sourceUrl: feed.sourceUrl,
            category: feed.category,
            publishedAt: published ? new Date(published) : new Date(),
            fetchedAt: new Date(),
            relevanceScore: 0,
            sourceCount: 1,
            groupId: null,
          });
        }
      } catch (err) {
        console.error(`[RSS] Failed to parse ${feed.url}:`, (err as Error).message);
      }
    });

    await Promise.allSettled(fetchPromises);
    return results;
  }

  private extractImage(item: Record<string, unknown>): string | null {
    // Try enclosure
    const enclosure = item.enclosure as { url?: string; type?: string } | undefined;
    if (enclosure?.url && enclosure.type?.startsWith("image/")) {
      return enclosure.url;
    }
    // Try media:content
    const mediaContent = item["media:content"] as { $?: { url?: string } } | undefined;
    if (mediaContent?.$?.url) return mediaContent.$.url;
    // Try media:thumbnail
    const mediaThumbnail = item["media:thumbnail"] as { $?: { url?: string } } | undefined;
    if (mediaThumbnail?.$?.url) return mediaThumbnail.$.url;
    // Try extracting from content HTML
    const content =
      (item["content:encoded"] as string | undefined) ??
      (item.content as string | undefined) ??
      "";
    const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch?.[1]) return imgMatch[1];
    return null;
  }
}
