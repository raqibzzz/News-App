"use client";

import { useState } from "react";
import Image from "next/image";
import { Bookmark, BookmarkCheck, ExternalLink, Newspaper, Users } from "lucide-react";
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
  const [imgError, setImgError] = useState(false);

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

  const showRealImage = !!article.imageUrl && !imgError;

  // Favicon URL via Google's public service
  const faviconUrl = article.sourceUrl
    ? `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(article.sourceUrl)}`
    : null;
  const [faviconError, setFaviconError] = useState(false);

  // Placeholder shown when there's no image or the image fails to load
  const ImagePlaceholder = ({ className }: { className?: string }) => (
    <div className={cn("flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-muted/80 to-muted/40", className)}>
      {faviconUrl && !faviconError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={faviconUrl}
          alt={article.source}
          className={cn("rounded-sm opacity-50", compact ? "w-6 h-6" : "w-10 h-10")}
          onError={() => setFaviconError(true)}
        />
      ) : (
        <Newspaper size={compact ? 20 : 32} className="text-muted-foreground/30" />
      )}
      <span className={cn(
        "font-medium text-muted-foreground/50 uppercase tracking-wide truncate text-center px-2",
        compact ? "text-[9px] max-w-[80px]" : "text-[10px] max-w-[140px]"
      )}>
        {article.source}
      </span>
    </div>
  );

  return (
    <Card className="group relative overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 border border-border/50 bg-card">
      <CardContent className={cn("p-0", compact && "flex")}>
        {/* Thumbnail — always rendered */}
        {!compact && (
          <a href={article.url} target="_blank" rel="noopener noreferrer" tabIndex={-1}>
            <div className="relative h-48 w-full overflow-hidden bg-muted">
              {showRealImage ? (
                <Image
                  src={article.imageUrl!}
                  alt={article.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  onError={() => setImgError(true)}
                  unoptimized
                />
              ) : (
                <ImagePlaceholder className="h-full w-full" />
              )}
            </div>
          </a>
        )}

        {/* Compact thumbnail — always rendered */}
        {compact && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            className="shrink-0"
          >
            <div className="relative h-24 w-24 overflow-hidden bg-muted">
              {showRealImage ? (
                <Image
                  src={article.imageUrl!}
                  alt={article.title}
                  fill
                  className="object-cover"
                  sizes="96px"
                  onError={() => setImgError(true)}
                  unoptimized
                />
              ) : (
                <ImagePlaceholder className="h-full w-full" />
              )}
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
