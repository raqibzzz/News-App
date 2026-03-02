import { prisma } from "./prisma";
import { deduplicateArticles } from "./dedup";
import { NewsAPIAdapter } from "./adapters/newsapi";
import { RSSAdapter } from "./adapters/rss";
import { HackerNewsAdapter } from "./adapters/hackernews";
import { RedditAdapter } from "./adapters/reddit";
import { Article } from "@/types/article";
import { FetchResult } from "@/types/article";

const adapters = [
  new NewsAPIAdapter(),
  new RSSAdapter(),
  new HackerNewsAdapter(),
  new RedditAdapter(),
];

export async function fetchAndStoreArticles(): Promise<FetchResult[]> {
  const results: FetchResult[] = [];
  const allArticles: Article[] = [];

  // Fetch from all adapters in parallel
  await Promise.allSettled(
    adapters.map(async (adapter) => {
      try {
        const articles = await adapter.fetch({ maxResults: 30 });
        allArticles.push(...articles);
        results.push({ source: adapter.name, count: articles.length, status: "success" });
        await prisma.fetchLog.create({
          data: { source: adapter.name, status: "success", count: articles.length },
        });
      } catch (err) {
        const error = (err as Error).message;
        results.push({ source: adapter.name, count: 0, status: "error", error });
        await prisma.fetchLog.create({
          data: { source: adapter.name, status: "error", count: 0, error },
        });
      }
    })
  );

  if (allArticles.length === 0) return results;

  // Get existing article URLs to avoid duplicates
  const existingArticles = await prisma.article.findMany({
    select: { url: true },
    where: {
      fetchedAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 48) },
    },
  });
  const existingUrls = new Set(existingArticles.map((a) => a.url));

  // Filter out already-stored articles
  const newArticles = allArticles.filter((a) => !existingUrls.has(a.url));

  if (newArticles.length === 0) return results;

  // Deduplicate and score
  const deduped = deduplicateArticles(newArticles);

  // Store in DB in batches
  const BATCH_SIZE = 50;
  for (let i = 0; i < deduped.length; i += BATCH_SIZE) {
    const batch = deduped.slice(i, i + BATCH_SIZE);
    await Promise.allSettled(
      batch.map((article) =>
        prisma.article.upsert({
          where: { url: article.url },
          create: {
            title: article.title,
            description: article.description,
            content: article.content,
            url: article.url,
            imageUrl: article.imageUrl,
            source: article.source,
            sourceUrl: article.sourceUrl,
            category: article.category,
            publishedAt: new Date(article.publishedAt),
            relevanceScore: article.relevanceScore,
            sourceCount: article.sourceCount,
            groupId: article.groupId,
          },
          update: {
            sourceCount: { increment: 0 }, // no-op, just upsert
          },
        })
      )
    );
  }

  // Clean up articles older than 7 days that aren't bookmarked
  await prisma.article.deleteMany({
    where: {
      fetchedAt: { lt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7) },
      bookmarks: { none: {} },
    },
  });

  return results;
}

export async function getLastFetchTime(): Promise<Date | null> {
  const log = await prisma.fetchLog.findFirst({
    where: { status: "success" },
    orderBy: { fetchedAt: "desc" },
  });
  return log?.fetchedAt ?? null;
}
