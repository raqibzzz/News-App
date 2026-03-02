"use client";

import { useState, useEffect } from "react";
import { TrendingUp, ExternalLink, Flame } from "lucide-react";
import { Article } from "@/types/article";
import { timeAgo, categoryColor } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function TrendingSection() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/trending?limit=5")
      .then((r) => r.json())
      .then((d) => setArticles(d.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 mb-4">
          <Flame size={18} className="text-orange-500" />
          <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
            Trending
          </h2>
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  if (articles.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Flame size={18} className="text-orange-500" />
        <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
          Trending Now
        </h2>
      </div>
      <ol className="space-y-4">
        {articles.map((article, i) => (
          <li key={article.id}>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex gap-3 group"
            >
              <span className="text-2xl font-black text-muted-foreground/30 leading-none tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                  {article.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge
                    variant="secondary"
                    className={cn("text-[10px] py-0 px-1.5", categoryColor(article.category))}
                  >
                    {article.category}
                  </Badge>
                  {article.sourceCount > 1 && (
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <TrendingUp size={9} />
                      {article.sourceCount} sources
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground ml-auto">
                    {timeAgo(article.publishedAt)}
                  </span>
                </div>
              </div>
            </a>
            {i < articles.length - 1 && (
              <div className="mt-4 border-t border-border/40" />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
