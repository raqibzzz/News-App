import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  const { searchParams } = req.nextUrl;
  const category = searchParams.get("category") ?? undefined;
  const source = searchParams.get("source") ?? undefined;
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const pageSize = Math.min(50, parseInt(searchParams.get("pageSize") ?? "20", 10));
  const sortBy = searchParams.get("sortBy") ?? "relevance";

  const where: Prisma.ArticleWhereInput = {};
  if (category && category !== "all") where.category = category;
  if (source) where.source = { contains: source };

  const orderBy: Prisma.ArticleOrderByWithRelationInput =
    sortBy === "publishedAt"
      ? { publishedAt: "desc" }
      : sortBy === "sourceCount"
      ? { sourceCount: "desc" }
      : { relevanceScore: "desc" };

  try {
    const [total, articles] = await Promise.all([
      prisma.article.count({ where }),
      prisma.article.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          title: true,
          description: true,
          url: true,
          imageUrl: true,
          source: true,
          sourceUrl: true,
          category: true,
          publishedAt: true,
          fetchedAt: true,
          relevanceScore: true,
          sourceCount: true,
          groupId: true,
        },
      }),
    ]);

    return NextResponse.json({
      data: articles,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    });
  } catch (err) {
    console.error("[/api/articles]", err);
    return NextResponse.json({ error: "Failed to fetch articles" }, { status: 500 });
  }
}
