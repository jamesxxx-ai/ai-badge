import { remainingRefreshMs } from "./refresh-budget";
import { checkRateLimit } from "./rate-limit";

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

export interface ExternalFetchOptions extends RequestInit {
  cacheKey?: string;
  cacheTtlMs?: number;
  rateLimitBucket?: string;
  rateLimitMaxPerMin?: number;
  retries?: number;
  timeoutMs?: number;
}

function sleep(ms: number): Promise<void> {
  if (remainingRefreshMs() <= ms) return Promise.reject(new Error("Refresh time budget exhausted"));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Unified external platform HTTP client with:
 * 1. In-memory TTL caching & inflight request coalescing
 * 2. Outbound per-platform rate-limit guard
 * 3. Exponential backoff retry on HTTP 429 / 5xx & network timeouts
 */
export async function fetchExternalJson<T>(
  url: string,
  options: ExternalFetchOptions = {}
): Promise<T> {
  const {
    cacheKey,
    cacheTtlMs = 0,
    rateLimitBucket,
    rateLimitMaxPerMin = 30,
    retries = 2,
    timeoutMs = 12_000,
    ...fetchInit
  } = options;

  const now = Date.now();
  if (cacheKey && cacheTtlMs > 0) {
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > now) {
      return hit.data as T;
    }
    const pending = inflightRequests.get(cacheKey);
    if (pending) {
      return pending as Promise<T>;
    }
  }

  if (rateLimitBucket) {
    const rl = checkRateLimit({
      key: `outbound:${rateLimitBucket}`,
      limit: rateLimitMaxPerMin,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      throw new Error(
        `External API rate limit guard triggered for ${rateLimitBucket}. Retry in ${rl.retryAfterSec}s.`
      );
    }
  }

  const exec = async (): Promise<T> => {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        if (remainingRefreshMs() <= 0) throw new Error("Refresh time budget exhausted");
        const res = await fetch(url, {
          ...fetchInit,
          signal: AbortSignal.timeout(Math.max(1,Math.min(timeoutMs,remainingRefreshMs()))),
        });

        // Handle GitHub / X / HF rate-limit responses gracefully
        if (res.status === 429 || (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0")) {
          const retryAfter = Number(res.headers.get("retry-after") || "2");
          if (attempt < retries && retryAfter <= 8) {
            await sleep(retryAfter * 1000);
            continue;
          }
          throw new Error(`Upstream API rate limited (HTTP ${res.status})`);
        }

        if (res.status >= 500 && attempt < retries) {
          await sleep(400 * Math.pow(2, attempt));
          continue;
        }

        if (!res.ok) {
          await res.body?.cancel();
          throw new Error(
            `Upstream HTTP ${res.status}`
          );
        }

        const json = (await res.json()) as T;
        if (cacheKey && cacheTtlMs > 0) {
          responseCache.set(cacheKey, {
            data: json,
            expiresAt: Date.now() + cacheTtlMs,
          });
        }
        return json;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < retries && !lastError.message.includes("HTTP 4")) {
          await sleep(400 * Math.pow(2, attempt));
          continue;
        }
        break;
      }
    }

    throw lastError ?? new Error("External API request failed");
  };

  if (cacheKey) {
    const promise = exec().finally(() => {
      inflightRequests.delete(cacheKey);
    });
    inflightRequests.set(cacheKey, promise);
    return promise;
  }

  return exec();
}
