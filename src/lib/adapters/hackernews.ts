import { Article } from "@/types/article";
import { BaseAdapter, FetchOptions } from "./base";

interface HNItem {
  id: number;
  title: string;
  url?: string;
  score: number;
  time: number;
  by: string;
  descendants?: number;
  type: string;
}

export class HackerNewsAdapter extends BaseAdapter {
  name = "Hacker News";
  sourceUrl = "https://news.ycombinator.com";

  async fetch(options: FetchOptions = {}): Promise<Article[]> {
    const max = options.maxResults ?? 30;
    try {
      const res = await fetch(
        "https://hacker-news.firebaseio.com/v0/topstories.json",
        { next: { revalidate: 900 } }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ids: number[] = await res.json();
      const topIds = ids.slice(0, max * 2); // fetch extra to account for no-URL stories

      const items = await Promise.allSettled(
        topIds.map((id) =>
          fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
            next: { revalidate: 900 },
          }).then((r) => r.json() as Promise<HNItem>)
        )
      );

      const articles: Article[] = [];
      for (const result of items) {
        if (result.status !== "fulfilled") continue;
        const item = result.value;
        if (!item || item.type !== "story") continue;
        if (!item.title) continue;

        // HN items without URLs are "Ask HN" etc — link to HN discussion
        const url = item.url ?? `https://news.ycombinator.com/item?id=${item.id}`;

        articles.push({
          id: "",
          title: item.title,
          description: `${item.score} points · ${item.descendants ?? 0} comments · by ${item.by}`,
          content: null,
          url,
          imageUrl: null,
          source: "Hacker News",
          sourceUrl: this.sourceUrl,
          category: "tech",
          publishedAt: new Date(item.time * 1000),
          fetchedAt: new Date(),
          relevanceScore: Math.min(item.score / 10, 100),
          sourceCount: 1,
          groupId: null,
        });

        if (articles.length >= max) break;
      }
      return articles;
    } catch (err) {
      console.error("[HackerNews] Fetch error:", err);
      return [];
    }
  }
}
