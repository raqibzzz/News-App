export type Category =
  | "world"
  | "tech"
  | "business"
  | "sports"
  | "science"
  | "entertainment"
  | "politics"
  | "general";

export interface Article {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  imageUrl: string | null;
  source: string;
  sourceUrl: string | null;
  category: string;
  publishedAt: Date | string;
  fetchedAt: Date | string;
  relevanceScore: number;
  sourceCount: number;
  groupId: string | null;
}

export interface ArticleWithBookmark extends Article {
  isBookmarked?: boolean;
  bookmarkId?: string;
}

export interface Bookmark {
  id: string;
  articleId: string;
  createdAt: Date | string;
  note: string | null;
  article: Article;
}

export interface FetchResult {
  source: string;
  count: number;
  status: "success" | "error";
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface SearchParams {
  q?: string;
  category?: string;
  source?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
  sortBy?: "relevance" | "publishedAt" | "sourceCount";
}

export const CATEGORIES: { value: Category; label: string; icon: string }[] = [
  { value: "world", label: "World", icon: "🌍" },
  { value: "tech", label: "Tech", icon: "💻" },
  { value: "business", label: "Business", icon: "📈" },
  { value: "sports", label: "Sports", icon: "⚽" },
  { value: "science", label: "Science", icon: "🔬" },
  { value: "entertainment", label: "Entertainment", icon: "🎬" },
  { value: "politics", label: "Politics", icon: "🏛️" },
  { value: "general", label: "General", icon: "📰" },
];

export const SOURCE_LABELS: Record<string, string> = {
  newsapi: "NewsAPI",
  reuters: "Reuters",
  bbc: "BBC News",
  ap: "AP News",
  techcrunch: "TechCrunch",
  hackernews: "Hacker News",
  reddit: "Reddit",
  theguardian: "The Guardian",
  wired: "Wired",
  ars_technica: "Ars Technica",
};
