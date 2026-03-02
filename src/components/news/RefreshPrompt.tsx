"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Rss, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RefreshPrompt() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleFetch = async () => {
    setLoading(true);
    setStatus("Fetching articles from all sources…");
    try {
      const res = await fetch("/api/fetch", { method: "POST" });
      const data = await res.json();
      const total = data.results?.reduce((sum: number, r: { count: number }) => sum + r.count, 0) ?? 0;
      setStatus(`Fetched ${total} articles! Refreshing…`);
      await new Promise((r) => setTimeout(r, 1000));
      router.refresh();
    } catch {
      setStatus("Failed to fetch. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border-2 border-dashed border-border bg-muted/30 p-10 text-center space-y-4">
      <div className="flex justify-center">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
          <Rss size={26} className="text-primary" />
        </div>
      </div>
      <div>
        <h2 className="text-lg font-semibold">No articles yet</h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
          Click the button below to fetch the latest news from Reuters, BBC, TechCrunch,
          Hacker News, AP News, and more.
        </p>
      </div>
      {status && (
        <p className="text-sm text-primary font-medium animate-pulse">{status}</p>
      )}
      <Button onClick={handleFetch} disabled={loading} size="lg">
        {loading ? (
          <RefreshCw size={16} className="mr-2 animate-spin" />
        ) : (
          <Zap size={16} className="mr-2" />
        )}
        {loading ? "Fetching…" : "Fetch Latest News"}
      </Button>
    </div>
  );
}
