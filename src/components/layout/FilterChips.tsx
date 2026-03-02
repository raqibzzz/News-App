"use client";

import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/types/article";
import { cn } from "@/lib/utils";

interface FilterChipsProps {
  activeCategory?: string;
  sortBy?: string;
  onSortChange?: (sort: string) => void;
}

export function FilterChips({ activeCategory, sortBy, onSortChange }: FilterChipsProps) {
  const router = useRouter();

  return (
    <div className="space-y-2">
      {/* Category chips — horizontal scroll on mobile */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => router.push("/")}
          className={cn(
            "px-3 py-1.5 rounded-full text-sm font-medium transition-all border whitespace-nowrap shrink-0",
            !activeCategory || activeCategory === "all"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-transparent border-border text-muted-foreground hover:border-foreground hover:text-foreground"
          )}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() =>
              cat.value === "general"
                ? router.push("/")
                : router.push(`/category/${cat.value}`)
            }
            className={cn(
              "px-3 py-1.5 rounded-full text-sm font-medium transition-all border whitespace-nowrap shrink-0",
              activeCategory === cat.value
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-transparent border-border text-muted-foreground hover:border-foreground hover:text-foreground"
            )}
          >
            {cat.icon} {cat.label}
          </button>
        ))}
      </div>

      {/* Sort pills — only when sort control enabled */}
      {onSortChange && (
        <div className="flex gap-1 items-center">
          <span className="text-xs text-muted-foreground mr-1">Sort:</span>
          {[
            { value: "relevance", label: "Relevant" },
            { value: "publishedAt", label: "Latest" },
            { value: "sourceCount", label: "Popular" },
          ].map((s) => (
            <button
              key={s.value}
              onClick={() => onSortChange(s.value)}
              className={cn(
                "px-2.5 py-1 rounded-full text-xs font-medium transition-all border",
                sortBy === s.value
                  ? "bg-accent text-accent-foreground border-border font-semibold"
                  : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
