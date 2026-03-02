import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  const limit = Math.min(20, parseInt(req.nextUrl.searchParams.get("limit") ?? "10", 10));

  try {
    // Trending = articles covered by 2+ sources OR high relevance score.
    // Use fetchedAt (not publishedAt) to include RSS articles published earlier.
    const since = new Date(Date.now() - 1000 * 60 * 60 * 72); // last 72h fetched
    const articles = await prisma.article.findMany({
      where: {
        fetchedAt: { gte: since },
        OR: [{ sourceCount: { gte: 2 } }, { relevanceScore: { gte: 30 } }],
      },
      orderBy: [{ sourceCount: "desc" }, { relevanceScore: "desc" }],
      take: limit,
    });

    return NextResponse.json({ data: articles });
  } catch (err) {
    console.error("[/api/trending]", err);
    return NextResponse.json({ error: "Failed to fetch trending" }, { status: 500 });
  }
}
