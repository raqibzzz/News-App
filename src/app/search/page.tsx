import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchBar } from "@/components/layout/SearchBar";
import { ArticleGrid } from "@/components/news/ArticleGrid";
import { ArticleCardSkeleton } from "@/components/news/ArticleCardSkeleton";

interface Props {
  searchParams: Promise<{
    q?: string;
    category?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  return {
    title: params.q ? `Search: "${params.q}"` : "Search News",
    description: `Search results for "${params.q ?? ""}"`,
  };
}

function buildApiUrl(params: Record<string, string | undefined>) {
  const url = new URLSearchParams();
  if (params.q) url.set("q", params.q);
  if (params.category && params.category !== "all") url.set("category", params.category);
  if (params.from) url.set("from", params.from);
  if (params.to) url.set("to", params.to);
  return `/api/search?${url.toString()}`;
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const apiUrl = buildApiUrl(params);
  const hasQuery = !!(params.q || params.category || params.from || params.to);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Search</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search across all articles by keyword, category, or date
        </p>
      </div>

      <SearchBar initialQuery={params.q} initialCategory={params.category} />

      {hasQuery && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium">
              {params.q ? (
                <>
                  Results for{" "}
                  <span className="text-primary">&ldquo;{params.q}&rdquo;</span>
                </>
              ) : (
                "Filtered articles"
              )}
            </h2>
          </div>
          <Suspense
            fallback={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ArticleCardSkeleton key={i} />
                ))}
              </div>
            }
          >
            <ArticleGrid
              apiUrl={apiUrl}
              emptyMessage={`No articles found${params.q ? ` for "${params.q}"` : ""}. Try different keywords.`}
            />
          </Suspense>
        </div>
      )}

      {!hasQuery && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg">Enter a search query to find articles</p>
          <p className="text-sm mt-2">
            Try searching for topics like &ldquo;climate&rdquo;, &ldquo;AI&rdquo;, or &ldquo;economy&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
