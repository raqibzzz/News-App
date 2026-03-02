"use client";

import { useState } from "react";
import Image from "next/image";
import { Bookmark, BookmarkCheck, ExternalLink, Users } from "lucide-react";
import { Article } from "@/types/article";
import { cn, timeAgo, categoryColor, getDomainFromUrl, truncateText } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ArticleCardProps {
  article: Article;
  isBookmarked?: boolean;
  onBookmarkToggle?: (articleId: string, isBookmarked: boolean) => void;
  compact?: boolean;
}

export function ArticleCard({
  article,
  isBookmarked = false,
  onBookmarkToggle,
  compact = false,
}: ArticleCardProps) {
  const [bookmarked, setBookmarked] = useState(isBookmarked);
  const [loading, setLoading] = useState(false);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      if (bookmarked) {
        await fetch(`/api/bookmarks?articleId=${article.id}`, { method: "DELETE" });
        setBookmarked(false);
      } else {
        await fetch("/api/bookmarks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ articleId: article.id }),
        });
        setBookmarked(true);
      }
      onBookmarkToggle?.(article.id, !bookmarked);
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="group relative overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 border border-border/50 bg-card">
      <CardContent className={cn("p-0", compact && "flex")}>
        {/* Thumbnail */}
        {article.imageUrl && !compact && (
          <a href={article.url} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
            <div className="relative h-48 w-full overflow-hidden bg-muted">
              <Image
                src={article.imageUrl}
                alt={article.title}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
                unoptimized
              />
            </div>
          </a>
        )}

        {/* Compact thumbnail */}
        {article.imageUrl && compact && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            className="shrink-0"
          >
            <div className="relative h-20 w-20 overflow-hidden bg-muted">
              <Image
                src={article.imageUrl}
                alt={article.title}
                fill
                className="object-cover"
                sizes="80px"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
                unoptimized
              />
            </div>
          </a>
        )}

        {/* Content */}
        <div className={cn("flex flex-col gap-2 p-4", compact && "flex-1 min-w-0")}>
          {/* Header: category + source */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className={cn("text-xs font-medium", categoryColor(article.category))}>
                {article.category}
              </Badge>
              {article.sourceCount > 1 && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users size={11} />
                  {article.sourceCount} sources
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={handleBookmark}
                disabled={loading}
                aria-label={bookmarked ? "Remove bookmark" : "Bookmark article"}
              >
                {bookmarked ? (
                  <BookmarkCheck size={15} className="text-primary fill-primary" />
                ) : (
                  <Bookmark size={15} />
                )}
              </Button>
            </div>
          </div>

          {/* Title */}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group/link"
          >
            <h3
              className={cn(
                "font-semibold leading-snug text-foreground group-hover/link:text-primary transition-colors",
                compact ? "text-sm line-clamp-2" : "text-base line-clamp-2"
              )}
            >
              {article.title}
            </h3>
          </a>

          {/* Description */}
          {article.description && !compact && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {truncateText(article.description, 160)}
            </p>
          )}

          {/* Footer: source + time */}
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-auto pt-1">
            <a
              href={article.sourceUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-foreground transition-colors truncate max-w-[60%]"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="w-4 h-4 rounded-sm bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                {article.source.charAt(0).toUpperCase()}
              </span>
              <span className="truncate">{article.source}</span>
              <ExternalLink size={10} className="shrink-0" />
            </a>
            <time className="shrink-0 tabular-nums">{timeAgo(article.publishedAt)}</time>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
