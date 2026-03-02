import { Article, Category } from "@/types/article";
import { BaseAdapter, FetchOptions } from "./base";

interface NewsAPIArticle {
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  urlToImage: string | null;
  source: { id: string | null; name: string };
  publishedAt: string;
}

interface NewsAPIResponse {
  status: string;
  totalResults: number;
  articles: NewsAPIArticle[];
  message?: string;
}

const CATEGORY_MAP: Record<string, string> = {
  world: "general",
  tech: "technology",
  business: "business",
  sports: "sports",
  science: "science",
  entertainment: "entertainment",
  politics: "general",
  general: "general",
};

export class NewsAPIAdapter extends BaseAdapter {
  name = "NewsAPI";
  sourceUrl = "https://newsapi.org";
  private apiKey: string;

  constructor() {
    super();
    this.apiKey = process.env.NEWSAPI_KEY ?? "";
  }

  async fetch(options: FetchOptions = {}): Promise<Article[]> {
    if (!this.apiKey) {
      console.warn("[NewsAPI] No API key configured, skipping.");
      return [];
    }

    const results: Article[] = [];
    const categories: Category[] = options.category
      ? [options.category]
      : ["world", "tech", "business", "sports", "science", "entertainment"];

    for (const cat of categories) {
      try {
        const apiCat = CATEGORY_MAP[cat] ?? "general";
        const url = `https://newsapi.org/v2/top-headlines?category=${apiCat}&language=en&pageSize=${options.maxResults ?? 20}&apiKey=${this.apiKey}`;
        const res = await fetch(url, { next: { revalidate: 900 } });
        if (!res.ok) {
          console.error(`[NewsAPI] HTTP ${res.status} for category ${cat}`);
          continue;
        }
        const data: NewsAPIResponse = await res.json();
        if (data.status !== "ok") {
          console.error(`[NewsAPI] Error: ${data.message}`);
          continue;
        }
        for (const article of data.articles) {
          if (!article.title || article.title === "[Removed]") continue;
          if (!article.url) continue;
          results.push({
            id: "",
            title: article.title,
            description: this.truncate(article.description, 300),
            content: this.truncate(article.content, 1000),
            url: article.url,
            imageUrl: article.urlToImage,
            source: article.source.name ?? "NewsAPI",
            sourceUrl: this.sourceUrl,
            category: cat,
            publishedAt: new Date(article.publishedAt),
            fetchedAt: new Date(),
            relevanceScore: 0,
            sourceCount: 1,
            groupId: null,
          });
        }
      } catch (err) {
        console.error(`[NewsAPI] Fetch error for category ${cat}:`, err);
      }
    }
    return results;
  }
}
