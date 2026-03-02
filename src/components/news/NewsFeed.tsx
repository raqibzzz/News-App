"use client";

import { useState } from "react";
import { ArticleGrid } from "./ArticleGrid";
import { FilterChips } from "@/components/layout/FilterChips";

interface NewsFeedProps {
  apiUrl: string;
  category?: string;
}

export function NewsFeed({ apiUrl, category }: NewsFeedProps) {
  const [sortBy, setSortBy] = useState("relevance");
  const [currentUrl, setCurrentUrl] = useState(() => {
    const url = new URL(apiUrl, "http://localhost");
    url.searchParams.set("sortBy", sortBy);
    return url.pathname + url.search;
  });

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    const url = new URL(apiUrl, "http://localhost");
    url.searchParams.set("sortBy", sort);
    setCurrentUrl(url.pathname + url.search);
  };

  return (
    <div className="space-y-4">
      <FilterChips activeCategory={category} sortBy={sortBy} onSortChange={handleSortChange} />
      <ArticleGrid
        apiUrl={currentUrl}
        emptyMessage={
          category
            ? `No articles in ${category} yet. Try refreshing news.`
            : "No articles yet. Click the refresh button to fetch news."
        }
      />
    </div>
  );
}
