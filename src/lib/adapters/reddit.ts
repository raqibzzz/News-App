import { Article, Category } from "@/types/article";
import { BaseAdapter, FetchOptions } from "./base";

interface RedditPost {
  data: {
    id: string;
    title: string;
    selftext: string;
    url: string;
    permalink: string;
    thumbnail: string;
    preview?: { images?: { source?: { url: string } }[] };
    score: number;
    num_comments: number;
    author: string;
    created_utc: number;
    subreddit: string;
    is_self: boolean;
    over_18: boolean;
  };
}

interface SubredditConfig {
  subreddit: string;
  category: Category;
}

const SUBREDDITS: SubredditConfig[] = [
  { subreddit: "worldnews", category: "world" },
  { subreddit: "technology", category: "tech" },
  { subreddit: "business", category: "business" },
  { subreddit: "economics", category: "business" },
  { subreddit: "sports", category: "sports" },
  { subreddit: "science", category: "science" },
  { subreddit: "movies", category: "entertainment" },
  { subreddit: "politics", category: "politics" },
];

export class RedditAdapter extends BaseAdapter {
  name = "Reddit";
  sourceUrl = "https://reddit.com";
  private clientId: string;
  private clientSecret: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor() {
    super();
    this.clientId = process.env.REDDIT_CLIENT_ID ?? "";
    this.clientSecret = process.env.REDDIT_CLIENT_SECRET ?? "";
  }

  private async getToken(): Promise<string | null> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }
    if (!this.clientId || !this.clientSecret) return null;
    try {
      const creds = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64");
      const res = await fetch("https://www.reddit.com/api/v1/access_token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${creds}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "NewsAggregator/1.0",
        },
        body: "grant_type=client_credentials",
      });
      if (!res.ok) return null;
      const data = await res.json();
      this.accessToken = data.access_token;
      this.tokenExpiry = Date.now() + data.expires_in * 1000 - 60000;
      return this.accessToken;
    } catch {
      return null;
    }
  }

  async fetch(options: FetchOptions = {}): Promise<Article[]> {
    const subreddits = options.category
      ? SUBREDDITS.filter((s) => s.category === options.category)
      : SUBREDDITS;

    const token = await this.getToken();
    const baseUrl = token
      ? "https://oauth.reddit.com"
      : "https://www.reddit.com";
    const headers: Record<string, string> = {
      "User-Agent": "NewsAggregator/1.0",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const results: Article[] = [];
    const fetchPromises = subreddits.map(async ({ subreddit, category }) => {
      try {
        const limit = options.maxResults ?? 25;
        const url = `${baseUrl}/r/${subreddit}/hot.json?limit=${limit}`;
        const res = await fetch(url, { headers, next: { revalidate: 900 } });
        if (!res.ok) return;
        const data = await res.json();
        const posts: RedditPost[] = data?.data?.children ?? [];
        for (const post of posts) {
          const { data: p } = post;
          if (p.over_18 || p.is_self) continue; // skip NSFW and text-only posts
          if (!p.title || !p.url) continue;

          // Get image
          let imageUrl: string | null = null;
          const preview = p.preview?.images?.[0]?.source?.url;
          if (preview) {
            imageUrl = preview.replace(/&amp;/g, "&");
          } else if (
            p.thumbnail &&
            p.thumbnail.startsWith("http") &&
            p.thumbnail !== "nsfw"
          ) {
            imageUrl = p.thumbnail;
          }

          results.push({
            id: "",
            title: p.title,
            description: `${p.score} upvotes · ${p.num_comments} comments · r/${p.subreddit}`,
            content: null,
            url: p.url,
            imageUrl,
            source: `Reddit r/${p.subreddit}`,
            sourceUrl: `https://reddit.com/r/${p.subreddit}`,
            category,
            publishedAt: new Date(p.created_utc * 1000),
            fetchedAt: new Date(),
            relevanceScore: Math.min(p.score / 100, 100),
            sourceCount: 1,
            groupId: null,
          });
        }
      } catch (err) {
        console.error(`[Reddit] Error fetching r/${subreddit}:`, err);
      }
    });

    await Promise.allSettled(fetchPromises);
    return results;
  }
}
