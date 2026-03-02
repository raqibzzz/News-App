import { NextRequest, NextResponse } from "next/server";
import { fetchAndStoreArticles, getLastFetchTime } from "@/lib/fetcher";
import { rateLimit } from "@/lib/rate-limit";

const FETCH_INTERVAL_MS = (parseInt(process.env.FETCH_INTERVAL_MINUTES ?? "15", 10)) * 60 * 1000;

let isFetching = false;

export async function GET(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  // Check if we recently fetched
  const lastFetch = await getLastFetchTime();
  if (lastFetch && Date.now() - lastFetch.getTime() < FETCH_INTERVAL_MS) {
    return NextResponse.json({
      status: "skipped",
      reason: "Recent fetch found",
      lastFetch: lastFetch.toISOString(),
      nextFetch: new Date(lastFetch.getTime() + FETCH_INTERVAL_MS).toISOString(),
    });
  }

  if (isFetching) {
    return NextResponse.json({ status: "in_progress", message: "Fetch already running" });
  }

  isFetching = true;
  try {
    const results = await fetchAndStoreArticles();
    return NextResponse.json({
      status: "success",
      results,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[/api/fetch]", err);
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 });
  } finally {
    isFetching = false;
  }
}

export async function POST(req: NextRequest) {
  // Force fetch (ignores interval)
  const limited = rateLimit(req);
  if (limited) return limited;

  if (isFetching) {
    return NextResponse.json({ status: "in_progress", message: "Fetch already running" });
  }

  isFetching = true;
  try {
    const results = await fetchAndStoreArticles();
    return NextResponse.json({ status: "success", results, fetchedAt: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 });
  } finally {
    isFetching = false;
  }
}
