// Rate limiting middleware (Phase 5).
// Dependency-free fixed-window limiter. Counters live in process memory,
// which matches the single-process deployment in the plan; the counters are
// per client key (IP by default) and reset each window. Limits answer with
// the standard error envelope plus a Retry-After header, so both humans and
// clients can back off correctly. Windows are pruned lazily so a flood of
// distinct keys cannot grow memory without bound.

import type { NextFunction, Request, Response } from "express";

export interface RateLimitOptions {
  /** Window length in milliseconds. */
  windowMs: number;
  /** Maximum requests per key per window. */
  max: number;
  /** Bucket name, used in the error message and log scope. */
  name: string;
  /** Key extractor; defaults to the client IP. */
  keyFn?: (req: Request) => string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 10_000;

export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, Bucket>();
  const keyFn = options.keyFn ?? ((req: Request) => req.ip ?? "unknown");
  let lastPrune = 0;

  const limiter = (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    if (now - lastPrune > options.windowMs || buckets.size >= MAX_BUCKETS) {
      lastPrune = now;
      for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
      }
      while (buckets.size >= MAX_BUCKETS) {
        const oldest = buckets.keys().next().value;
        if (oldest === undefined) break;
        buckets.delete(oldest);
      }
    }
    const key = `${options.name}:${keyFn(req)}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    const remaining = Math.max(0, options.max - bucket.count);
    res.setHeader("X-RateLimit-Limit", String(options.max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));
    if (bucket.count > options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.status(429).json({
        error: {
          code: "rate_limited",
          message: `Too many requests (${options.name}). Please retry after ${retryAfterSeconds} seconds.`,
        },
      });
      return;
    }
    next();
  };

  /** Test hook: current bucket count for a key (or total tracked keys). */
  limiter.bucketCount = (): number => buckets.size;
  limiter.reset = (): void => buckets.clear();
  return limiter;
}
