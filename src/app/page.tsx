import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsFeed } from "@/components/news/NewsFeed";
import { TrendingSection } from "@/components/news/TrendingSection";
import { ArticleCardSkeleton } from "@/components/news/ArticleCardSkeleton";
import { prisma } from "@/lib/prisma";
import { getLastFetchTime } from "@/lib/fetcher";
import { RefreshPrompt } from "@/components/news/RefreshPrompt";

export const metadata: Metadata = {
  title: "NewsFlow — Latest Headlines",
};

async function getArticleCount() {
  return prisma.article.count();
}

export default async function HomePage() {
  const [count, lastFetch] = await Promise.all([
    getArticleCount(),
    getLastFetchTime(),
  ]);

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Top Headlines</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {count > 0
              ? `${count.toLocaleString()} articles from trusted sources`
              : "Fetch your first batch of news to get started"}
          </p>
        </div>
        {lastFetch && (
          <p className="text-xs text-muted-foreground shrink-0">
            Updated{" "}
            {new Date(lastFetch).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
      </div>

      {/* Fetch prompt if no articles */}
      {count === 0 && <RefreshPrompt />}

      <div className="flex gap-8">
        {/* Main feed */}
        <div className="flex-1 min-w-0">
          <Suspense
            fallback={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 9 }).map((_, i) => (
                  <ArticleCardSkeleton key={i} />
                ))}
              </div>
            }
          >
            <NewsFeed apiUrl="/api/articles?sortBy=relevance" />
          </Suspense>
        </div>

        {/* Sidebar */}
        <aside className="hidden xl:block w-72 shrink-0">
          <div className="sticky top-20 space-y-6">
            <div className="rounded-xl border border-border/50 bg-card p-4">
              <TrendingSection />
            </div>
            <div className="rounded-xl border border-border/50 bg-card p-4">
              <SourceStats />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

async function SourceStats() {
  const sources = await prisma.article.groupBy({
    by: ["source"],
    _count: { source: true },
    orderBy: { _count: { source: "desc" } },
    take: 8,
  });

  if (sources.length === 0) return null;

  return (
    <div>
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
        Sources
      </h3>
      <ul className="space-y-2">
        {sources.map((s) => (
          <li key={s.source} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
                {s.source.charAt(0).toUpperCase()}
              </span>
              <span className="text-muted-foreground truncate max-w-[140px]">{s.source}</span>
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">{s._count.source}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
