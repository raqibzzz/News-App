"use client";

import { useState, useEffect } from "react";
import { ArticleCard } from "./ArticleCard";
import { ArticleCardSkeleton } from "./ArticleCardSkeleton";
import { Bookmark, AlertCircle } from "lucide-react";
import { Article } from "@/types/article";

interface BookmarkWithArticle {
  id: string;
  articleId: string;
  createdAt: string;
  note: string | null;
  article: Article;
}

export function BookmarksClient() {
  const [bookmarks, setBookmarks] = useState<BookmarkWithArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/bookmarks")
      .then((r) => r.json())
      .then((d) => setBookmarks(d.data ?? []))
      .catch(() => setError("Failed to load bookmarks."))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = (articleId: string) => {
    setBookmarks((prev) => prev.filter((b) => b.articleId !== articleId));
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <ArticleCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
        <AlertCircle size={36} className="text-destructive" />
        <p>{error}</p>
      </div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-muted-foreground">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
          <Bookmark size={28} className="text-muted-foreground" />
        </div>
        <p className="text-lg font-medium">No saved articles</p>
        <p className="text-sm text-center max-w-sm">
          Bookmark articles from the news feed to read them later. Look for the{" "}
          <Bookmark size={14} className="inline" /> icon on any article card.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {bookmarks.length} saved {bookmarks.length === 1 ? "article" : "articles"}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {bookmarks.map((bookmark) => (
          <ArticleCard
            key={bookmark.id}
            article={bookmark.article}
            isBookmarked={true}
            onBookmarkToggle={(articleId, isNowBookmarked) => {
              if (!isNowBookmarked) handleRemove(articleId);
            }}
          />
        ))}
      </div>
    </div>
  );
}
