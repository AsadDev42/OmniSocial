// Runs the SQL migrations against DATABASE_URL and exits.
// The API also runs them at boot; this script exists for deploy pipelines
// that prefer migrating as a separate step. Usage: npm run migrate -w @wat/api

import { loadConfig } from "../src/config/env";
import { createRepositories } from "../src/db/index";
import { closeStores } from "../src/config/db";

async function main(): Promise<void> {
  const config = loadConfig();
  if (!config.databaseUrl) {
    console.error("[migrate] DATABASE_URL is not set; nothing to migrate");
    process.exit(1);
  }
  const repos = await createRepositories(config);
  await repos.close();
  await closeStores();
  console.log("[migrate] done");
}

main().catch((err) => {
  console.error("[migrate] failed", err);
  process.exit(1);
});
