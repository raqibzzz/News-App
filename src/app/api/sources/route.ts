import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  try {
    const sources = await prisma.article.groupBy({
      by: ["source"],
      _count: { source: true },
      orderBy: { _count: { source: "desc" } },
    });

    return NextResponse.json({
      data: sources.map((s) => ({ name: s.source, count: s._count.source })),
    });
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch sources" }, { status: 500 });
  }
}
