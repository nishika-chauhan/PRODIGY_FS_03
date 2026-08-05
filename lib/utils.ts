import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional Tailwind classes without duplicate/conflicting utilities. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format integer cents as a locale-aware currency string. */
export function formatPrice(cents: number, currency = "usd"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

/** Generate a human-readable order tracking number, e.g. FSC-2026-04821. */
export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `FSC-${year}-${rand}`;
}

// ----------------------------------------------------------------------------
// Minimal in-memory sliding-window rate limiter.
//
// This is process-local and resets on redeploy — fine for a single Next.js
// server instance or as a first line of defense in front of a real store
// (e.g. Upstash Redis, Vercel KV) in a multi-instance deployment. Swap the
// Map for a Redis-backed counter for production horizontal scaling.
// ----------------------------------------------------------------------------

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * @param key        Unique identifier for the caller, e.g. `checkout:${ip}`.
 * @param limit      Max requests allowed within the window.
 * @param windowMs   Window size in milliseconds.
 */
export function rateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (existing.count >= limit) {
    return { ok: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return { ok: true, remaining: limit - existing.count, resetAt: existing.resetAt };
}
