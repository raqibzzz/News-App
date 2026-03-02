import type { Metadata } from "next";
import { BookmarksClient } from "@/components/news/BookmarksClient";

export const metadata: Metadata = {
  title: "Saved Articles",
  description: "Your bookmarked articles for later reading.",
};

export default function BookmarksPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Saved Articles</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Articles you&apos;ve bookmarked for later reading
        </p>
      </div>
      <BookmarksClient />
    </div>
  );
}
