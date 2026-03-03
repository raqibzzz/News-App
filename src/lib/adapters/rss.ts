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
  // BetaKit — Canadian startup & tech news
  {
    name: "BetaKit",
    url: "https://betakit.com/feed/",
    sourceUrl: "https://betakit.com",
    category: "tech",
  },
  // VentureBeat — AI, tech, and startup news
  {
    name: "VentureBeat",
    url: "https://venturebeat.com/feed/",
    sourceUrl: "https://venturebeat.com",
    category: "tech",
  },
  {
    name: "VentureBeat",
    url: "https://venturebeat.com/category/ai/feed/",
    sourceUrl: "https://venturebeat.com",
    category: "tech",
  },
  // TechCrunch — AI category
  {
    name: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
    sourceUrl: "https://techcrunch.com",
    category: "tech",
  },
  // The Verge — tech and AI
  {
    name: "The Verge",
    url: "https://www.theverge.com/rss/index.xml",
    sourceUrl: "https://theverge.com",
    category: "tech",
  },
  {
    name: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    sourceUrl: "https://theverge.com",
    category: "tech",
  },
  // MIT Technology Review — AI and emerging tech
  {
    name: "MIT Tech Review",
    url: "https://www.technologyreview.com/feed/",
    sourceUrl: "https://technologyreview.com",
    category: "tech",
  },
  // AI News — dedicated AI industry news
  {
    name: "AI News",
    url: "https://www.artificialintelligence-news.com/feed/",
    sourceUrl: "https://artificialintelligence-news.com",
    category: "tech",
  },
  // 9to5Mac & 9to5Google — product/consumer tech
  {
    name: "9to5Mac",
    url: "https://9to5mac.com/feed/",
    sourceUrl: "https://9to5mac.com",
    category: "tech",
  },
  {
    name: "9to5Google",
    url: "https://9to5google.com/feed/",
    sourceUrl: "https://9to5google.com",
    category: "tech",
  },
];

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (compatible; NewsAggregator/1.0; +https://newsaggregator.local)",
  },
  customFields: {
    item: [
      ["media:content", "media:content"],
      ["media:thumbnail", "media:thumbnail"],
      ["media:group", "media:group"],
    ],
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
          const raw = item as unknown as Record<string, unknown>;
          const imageUrl = this.extractImage(raw);
          const published = item.pubDate || item.isoDate;
          results.push({
            id: "",
            title: item.title.trim(),
            description: this.truncate(
              item.contentSnippet ?? item.content ?? (raw["summary"] as string | undefined) ?? null,
              300
            ),
            content: this.truncate(item.content ?? (raw["content:encoded"] as string | undefined) ?? null, 1000),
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
    // Try enclosure (any image type, or no type specified)
    const enclosure = item.enclosure as { url?: string; type?: string } | undefined;
    if (enclosure?.url) {
      if (!enclosure.type || enclosure.type.startsWith("image/")) {
        return enclosure.url;
      }
    }

    // Helper to pull a URL from various media:* shapes
    const mediaUrl = (field: unknown): string | null => {
      if (!field) return null;
      // Array of media items — pick the largest or first
      if (Array.isArray(field)) {
        for (const el of field) {
          const u = mediaUrl(el);
          if (u) return u;
        }
        return null;
      }
      // { $: { url } }  ← rss-parser attribute bag
      const attrs = (field as Record<string, unknown>)?.["$"] as Record<string, string> | undefined;
      if (attrs?.url) return attrs.url;
      // { url: string }
      const direct = (field as Record<string, unknown>)?.url;
      if (typeof direct === "string") return direct;
      return null;
    };

    // Try media:content
    const mc = mediaUrl(item["media:content"]);
    if (mc) return mc;

    // Try media:thumbnail
    const mt = mediaUrl(item["media:thumbnail"]);
    if (mt) return mt;

    // Try media:group → may contain nested media:content / media:thumbnail
    const group = item["media:group"] as Record<string, unknown> | undefined;
    if (group) {
      const gmc = mediaUrl(group["media:content"]);
      if (gmc) return gmc;
      const gmt = mediaUrl(group["media:thumbnail"]);
      if (gmt) return gmt;
    }

    // Try extracting first <img> from content HTML
    const content =
      (item["content:encoded"] as string | undefined) ??
      (item.content as string | undefined) ??
      (item.summary as string | undefined) ??
      "";
    const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch?.[1]) return imgMatch[1];

    return null;
  }
}
