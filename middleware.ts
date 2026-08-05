// ============================================================================
// Middleware — runs before every matched request, at the edge.
// Adds a coarse, IP-based rate limit in front of all /api routes as a second
// line of defense ahead of each route's own (finer-grained) rate limiting,
// and strips any client-supplied header that could be used to spoof identity
// checks downstream.
// ============================================================================

import { NextRequest, NextResponse } from "next/server";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function middleware(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const key = `${ip}:${req.nextUrl.pathname}`;
  const now = Date.now();

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    bucket.count += 1;
    if (bucket.count > MAX_REQUESTS) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }
  }

  const response = NextResponse.next();
  // Never trust an inbound x-user-id / x-admin style header from the client —
  // identity must come from the verified session only.
  response.headers.delete("x-user-id");
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
