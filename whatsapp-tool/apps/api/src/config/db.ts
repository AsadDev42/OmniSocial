// Lazy data-store clients. Nothing connects at import time, so the skeleton
// boots (and /health answers) even when Postgres or Redis are not running yet.
// Real query code lands in later phases.

import { Pool } from "pg";
import Redis from "ioredis";
import type { AppConfig } from "./env";

let pool: Pool | null = null;
let redis: Redis | null = null;

export function getPool(config: AppConfig): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: config.databaseUrl });
  }
  return pool;
}

export function getRedis(config: AppConfig): Redis {
  if (!redis) {
    redis = new Redis(config.redisUrl, {
      // Do not crash the API if Redis is briefly unavailable; callers retry.
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
  }
  return redis;
}

export async function closeStores(): Promise<void> {
  if (redis) {
    redis.disconnect();
    redis = null;
  }
  if (pool) {
    await pool.end();
    pool = null;
  }
}
