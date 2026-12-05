export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  resetAtMs: number;
}

const buckets = new Map<string, number[]>();

/**
 * Sliding-window rate limiter for verification code generation, MCP verify calls, and API syncs.
 */
export function checkRateLimit({
  key,
  limit,
  windowMs,
  nowMs = Date.now(),
}: RateLimitOptions): RateLimitResult {
  const windowStart = nowMs - windowMs;
  const existing = buckets.get(key) ?? [];
  const validTimestamps = existing.filter((ts) => ts > windowStart);

  if (validTimestamps.length >= limit) {
    const oldest = validTimestamps[0]!;
    const resetAtMs = oldest + windowMs;
    const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
    buckets.set(key, validTimestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
      resetAtMs,
    };
  }

  validTimestamps.push(nowMs);
  buckets.set(key, validTimestamps);

  return {
    allowed: true,
    remaining: Math.max(0, limit - validTimestamps.length),
    retryAfterSec: 0,
    resetAtMs: nowMs + windowMs,
  };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}
