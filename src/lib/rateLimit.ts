/**
 * Fixed-window rate limiter keyed by client IP.
 *
 * In-memory, so on serverless it limits per warm instance — enough to stop a
 * casual script hammering the form. Production would swap this for a shared
 * store (Upstash Redis, Cloudflare rate limiting) behind the same function.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;

const g = globalThis as unknown as { __rl?: Map<string, { count: number; reset: number }> };
const hits = (g.__rl ??= new Map());

export function rateLimit(key: string, now = Date.now()): { ok: boolean; retryAfterSec: number } {
  const entry = hits.get(key);
  if (!entry || entry.reset <= now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return { ok: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > MAX_HITS) return { ok: false, retryAfterSec: Math.ceil((entry.reset - now) / 1000) };
  return { ok: true, retryAfterSec: 0 };
}
