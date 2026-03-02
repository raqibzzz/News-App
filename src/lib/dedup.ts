import { Article } from "@/types/article";

/**
 * Compute cosine similarity between two title strings using word frequency vectors.
 */
function cosineSimilarity(a: string, b: string): number {
  const tokenize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2);

  const wordsA = tokenize(a);
  const wordsB = tokenize(b);

  if (wordsA.length === 0 || wordsB.length === 0) return 0;

  const freq = (words: string[]): Record<string, number> => {
    const map: Record<string, number> = {};
    for (const w of words) map[w] = (map[w] ?? 0) + 1;
    return map;
  };

  const fa = freq(wordsA);
  const fb = freq(wordsB);
  const vocab = new Set([...Object.keys(fa), ...Object.keys(fb)]);

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const word of vocab) {
    const va = fa[word] ?? 0;
    const vb = fb[word] ?? 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Levenshtein distance for short title comparison.
 */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

const SIMILARITY_THRESHOLD = 0.65;

export function areDuplicates(a: Article, b: Article): boolean {
  const titleA = a.title.trim();
  const titleB = b.title.trim();

  // Exact match
  if (titleA.toLowerCase() === titleB.toLowerCase()) return true;

  // Cosine similarity on titles
  const cosine = cosineSimilarity(titleA, titleB);
  if (cosine >= SIMILARITY_THRESHOLD) return true;

  // Levenshtein for short titles
  if (titleA.length < 80 && titleB.length < 80) {
    const maxLen = Math.max(titleA.length, titleB.length);
    const dist = levenshtein(titleA.toLowerCase(), titleB.toLowerCase());
    if (dist / maxLen < 0.25) return true;
  }

  return false;
}

interface ArticleGroup {
  representative: Article;
  duplicates: Article[];
  sourceCount: number;
}

/**
 * Group articles by similarity, returning deduplicated list with source counts.
 */
export function deduplicateArticles(articles: Article[]): Article[] {
  const groups: ArticleGroup[] = [];

  for (const article of articles) {
    let matched = false;
    for (const group of groups) {
      if (areDuplicates(group.representative, article)) {
        group.duplicates.push(article);
        group.sourceCount++;
        matched = true;
        // Keep the one with an image as representative, or the more recent one
        if (!group.representative.imageUrl && article.imageUrl) {
          const old = group.representative;
          group.representative = { ...article, sourceCount: group.sourceCount };
          group.duplicates = group.duplicates.filter((d) => d !== article);
          group.duplicates.push(old);
        }
        break;
      }
    }
    if (!matched) {
      groups.push({ representative: article, duplicates: [], sourceCount: 1 });
    }
  }

  // Build final list with relevance scores and group IDs
  return groups.map((group) => {
    const groupId = crypto.randomUUID();
    const recencyBoost = Math.max(
      0,
      1 - (Date.now() - new Date(group.representative.publishedAt).getTime()) / (1000 * 60 * 60 * 48)
    );
    const sourceBoost = Math.min(group.sourceCount * 20, 60);
    const relevanceScore = recencyBoost * 40 + sourceBoost;

    return {
      ...group.representative,
      groupId,
      sourceCount: group.sourceCount,
      relevanceScore,
    };
  });
}

/**
 * Merge new articles with existing ones (from DB), updating sourceCount and relevance.
 */
export function mergeWithExisting(
  newArticles: Article[],
  existingUrls: Set<string>
): Article[] {
  return newArticles.filter((a) => !existingUrls.has(a.url));
}
