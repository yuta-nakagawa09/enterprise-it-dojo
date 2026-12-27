import { NextResponse } from "next/server";

export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 60;

export interface RateLimiterOptions {
  readonly windowMs: number;
  readonly maxRequests: number;
  readonly maxEntries?: number;
  readonly now?: () => number;
}

export type RateLimitResult =
  | {
      readonly allowed: true;
      readonly remaining: number;
      readonly resetAt: number;
    }
  | {
      readonly allowed: false;
      readonly retryAfterSeconds: number;
      readonly resetAt: number;
    };

export interface RateLimiter {
  check(key: string): RateLimitResult;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const {
    windowMs,
    maxRequests,
    maxEntries = 2000,
    now = Date.now,
  } = options;
  const buckets = new Map<string, Bucket>();

  function pruneExpired(currentTime: number): void {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= currentTime) {
        buckets.delete(key);
      }
    }
  }

  return {
    check(key: string): RateLimitResult {
      const currentTime = now();
      const existing = buckets.get(key);

      if (!existing || existing.resetAt <= currentTime) {
        if (buckets.size >= maxEntries) {
          pruneExpired(currentTime);
        }
        if (buckets.size >= maxEntries) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey !== undefined) {
            buckets.delete(oldestKey);
          }
        }
        const resetAt = currentTime + windowMs;
        buckets.set(key, { count: 1, resetAt });
        return {
          allowed: true,
          remaining: Math.max(0, maxRequests - 1),
          resetAt,
        };
      }

      if (existing.count >= maxRequests) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((existing.resetAt - currentTime) / 1000),
        );
        return {
          allowed: false,
          retryAfterSeconds,
          resetAt: existing.resetAt,
        };
      }

      existing.count += 1;
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - existing.count),
        resetAt: existing.resetAt,
      };
    },
  };
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length > 0 && first.length <= 64) {
      return first;
    }
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length > 0 && realIp.length <= 64) {
    return realIp;
  }

  return "anonymous";
}

function getConfiguredMaxRequests(): number {
  const raw = process.env.API_RATE_LIMIT_MAX;
  if (!raw) return DEFAULT_RATE_LIMIT_MAX_REQUESTS;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 10_000) {
    return DEFAULT_RATE_LIMIT_MAX_REQUESTS;
  }
  return parsed;
}

const defaultApiMaxRequests = getConfiguredMaxRequests();
const defaultApiLimiter = createRateLimiter({
  windowMs: DEFAULT_RATE_LIMIT_WINDOW_MS,
  maxRequests: defaultApiMaxRequests,
});

export function enforceApiRateLimit(
  request: Request,
  routeKey: string,
): NextResponse | null {
  const clientIp = extractClientIp(request.headers);
  const result = defaultApiLimiter.check(`${routeKey}:${clientIp}`);

  if (result.allowed) {
    return null;
  }

  return NextResponse.json(
    { error: "Too many requests" },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(defaultApiMaxRequests),
        "X-RateLimit-Remaining": "0",
        "Cache-Control": "no-store",
      },
    },
  );
}
