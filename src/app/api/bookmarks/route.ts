import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  const page = Math.max(1, parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10));
  const pageSize = Math.min(50, parseInt(req.nextUrl.searchParams.get("pageSize") ?? "20", 10));

  try {
    const [total, bookmarks] = await Promise.all([
      prisma.bookmark.count(),
      prisma.bookmark.findMany({
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { article: true },
      }),
    ]);

    return NextResponse.json({
      data: bookmarks,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    });
  } catch (err) {
    console.error("[/api/bookmarks GET]", err);
    return NextResponse.json({ error: "Failed to fetch bookmarks" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  try {
    const body = await req.json();
    const { articleId, note } = body as { articleId?: string; note?: string };
    if (!articleId) {
      return NextResponse.json({ error: "articleId is required" }, { status: 400 });
    }

    const article = await prisma.article.findUnique({ where: { id: articleId } });
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const bookmark = await prisma.bookmark.upsert({
      where: { articleId },
      create: { articleId, note: note ?? null },
      update: { note: note ?? null },
    });

    return NextResponse.json(bookmark, { status: 201 });
  } catch (err) {
    console.error("[/api/bookmarks POST]", err);
    return NextResponse.json({ error: "Failed to save bookmark" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  const articleId = req.nextUrl.searchParams.get("articleId");
  if (!articleId) {
    return NextResponse.json({ error: "articleId is required" }, { status: 400 });
  }

  try {
    await prisma.bookmark.delete({ where: { articleId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Bookmark not found" }, { status: 404 });
  }
}
