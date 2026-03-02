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

  // Get existing articles to check which URLs we've seen and which lack images
  const existingArticles = await prisma.article.findMany({
    select: { url: true, imageUrl: true },
    where: {
      fetchedAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 48) },
    },
  });
  const existingUrlMap = new Map(existingArticles.map((a) => [a.url, a.imageUrl]));

  // Separate brand-new articles from those already in DB
  const newArticles = allArticles.filter((a) => !existingUrlMap.has(a.url));
  // Articles already in DB that have no imageUrl but the new fetch does
  const imageUpdates = allArticles.filter(
    (a) => existingUrlMap.has(a.url) && !existingUrlMap.get(a.url) && a.imageUrl
  );

  // Backfill missing images on existing articles
  if (imageUpdates.length > 0) {
    await Promise.allSettled(
      imageUpdates.map((a) =>
        prisma.article.update({
          where: { url: a.url },
          data: { imageUrl: a.imageUrl },
        })
      )
    );
  }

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
            // If image was missing, fill it in
            imageUrl: article.imageUrl ?? undefined,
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
