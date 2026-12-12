// Minimal SQL migration runner.
// Applies every not-yet-applied .sql file from apps/api/migrations in file
// name order and records it in schema_migrations. Runs at API boot when
// DATABASE_URL is set, and from tests against a real or emulated Postgres.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/** Anything that can run a parameterised query (a pg Pool satisfies this). */
export interface SqlExecutor {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
}

/** apps/api/migrations, resolved from both src/db and dist/db. */
export function migrationsDir(): string {
  return path.resolve(__dirname, "../../migrations");
}

export async function runMigrations(
  exec: SqlExecutor,
  dir: string = migrationsDir(),
): Promise<string[]> {
  await exec.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name TEXT PRIMARY KEY,
       applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
  );
  const { rows } = await exec.query<{ name: string }>("SELECT name FROM schema_migrations");
  const applied = new Set(rows.map((r) => r.name));

  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  const done: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    await exec.query(sql);
    await exec.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    done.push(file);
  }
  return done;
}
