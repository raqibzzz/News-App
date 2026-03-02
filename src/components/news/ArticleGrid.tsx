"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ArticleCard } from "./ArticleCard";
import { ArticleCardSkeleton } from "./ArticleCardSkeleton";
import { Article } from "@/types/article";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ArticleGridProps {
  initialArticles?: Article[];
  apiUrl: string;
  bookmarkedIds?: Set<string>;
  onBookmarkToggle?: (articleId: string, isBookmarked: boolean) => void;
  emptyMessage?: string;
}

export function ArticleGrid({
  initialArticles = [],
  apiUrl,
  bookmarkedIds = new Set(),
  onBookmarkToggle,
  emptyMessage = "No articles found.",
}: ArticleGridProps) {
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(initialArticles.length === 0);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(initialArticles.length === 0);

  const fetchArticles = useCallback(
    async (pageNum: number, reset = false) => {
      setLoading(true);
      setError(null);
      try {
        const sep = apiUrl.includes("?") ? "&" : "?";
        const url = `${apiUrl}${sep}page=${pageNum}&pageSize=20`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setArticles((prev) => (reset ? data.data : [...prev, ...data.data]));
        setHasMore(data.hasMore);
        setPage(pageNum);
      } catch (err) {
        setError("Failed to load articles. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [apiUrl]
  );

  useEffect(() => {
    if (isFirstLoad.current) {
      fetchArticles(1, true);
      isFirstLoad.current = false;
    }
  }, [fetchArticles]);

  // Re-fetch when apiUrl changes
  useEffect(() => {
    setArticles([]);
    setPage(1);
    setHasMore(true);
    fetchArticles(1, true);
  }, [apiUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // Infinite scroll
  useEffect(() => {
    const el = loaderRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          fetchArticles(page + 1);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, page, fetchArticles]);

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-muted-foreground">
        <AlertCircle size={40} className="text-destructive" />
        <p>{error}</p>
        <Button variant="outline" onClick={() => fetchArticles(1, true)}>
          <RefreshCw size={16} className="mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  if (!loading && articles.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-muted-foreground">
        <p className="text-lg">{emptyMessage}</p>
        <Button variant="outline" onClick={() => fetchArticles(1, true)}>
          <RefreshCw size={16} className="mr-2" />
          Refresh
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            isBookmarked={bookmarkedIds.has(article.id)}
            onBookmarkToggle={onBookmarkToggle}
          />
        ))}
        {loading &&
          Array.from({ length: 6 }).map((_, i) => (
            <ArticleCardSkeleton key={`skel-${i}`} />
          ))}
      </div>
      {/* Infinite scroll trigger */}
      <div ref={loaderRef} className="h-10 mt-4" />
      {!hasMore && articles.length > 0 && (
        <p className="text-center text-sm text-muted-foreground py-6">
          You&apos;ve seen all articles.
        </p>
      )}
    </div>
  );
}
