// Repository factory: Postgres in production, in-memory otherwise.
// Selection rule: DATABASE_URL set -> Postgres (migrations applied first);
// not set -> in-memory (tests, smoke, credential-free local runs).

import type { AppConfig } from "../config/env";
import { getPool } from "../config/db";
import { runMigrations, type SqlExecutor } from "./migrate";
import { createMemoryRepositories } from "./memory.repositories";
import { createPostgresRepositories } from "./postgres.repositories";
import type { Repositories } from "./repositories";

export type { Repositories } from "./repositories";
export type { SqlExecutor } from "./migrate";
export { runMigrations } from "./migrate";
export { createMemoryRepositories } from "./memory.repositories";
export { createPostgresRepositories } from "./postgres.repositories";

export async function createRepositories(config: AppConfig): Promise<Repositories> {
  if (!config.databaseUrl) {
    console.log("[db] DATABASE_URL not set, using in-memory repositories");
    return createMemoryRepositories();
  }
  const pool = getPool(config);
  const exec: SqlExecutor = {
    query: async <T extends Record<string, unknown>>(
      text: string,
      params?: unknown[],
    ): Promise<{ rows: T[] }> => {
      const result = await pool.query(text, params as unknown[]);
      return { rows: result.rows as T[] };
    },
  };
  const applied = await runMigrations(exec);
  if (applied.length > 0) {
    console.log(`[db] applied migrations: ${applied.join(", ")}`);
  }
  console.log("[db] using PostgreSQL repositories");
  return createPostgresRepositories(exec);
}
