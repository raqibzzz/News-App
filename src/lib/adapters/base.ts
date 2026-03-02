import { Article, Category } from "@/types/article";

export interface FetchOptions {
  category?: Category;
  maxResults?: number;
}

export abstract class BaseAdapter {
  abstract name: string;
  abstract sourceUrl: string;

  abstract fetch(options?: FetchOptions): Promise<Article[]>;

  protected normalizeCategory(raw: string | undefined): Category {
    if (!raw) return "general";
    const lower = raw.toLowerCase();
    const map: Record<string, Category> = {
      world: "world",
      international: "world",
      global: "world",
      technology: "tech",
      tech: "tech",
      science: "science",
      sci: "science",
      business: "business",
      finance: "business",
      economy: "business",
      sports: "sports",
      sport: "sports",
      entertainment: "entertainment",
      culture: "entertainment",
      arts: "entertainment",
      politics: "politics",
      political: "politics",
      government: "politics",
      health: "science",
      environment: "science",
      climate: "science",
      startup: "tech",
      ai: "tech",
      "artificial intelligence": "tech",
    };
    for (const [key, val] of Object.entries(map)) {
      if (lower.includes(key)) return val;
    }
    return "general";
  }

  protected truncate(text: string | null | undefined, maxLen = 500): string | null {
    if (!text) return null;
    return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
  }
}
