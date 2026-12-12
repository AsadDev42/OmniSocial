// Builds the tool and stages a ready-to-run folder for Prisma Compute
// (framework "custom": Compute uploads this folder as it is and starts the entrypoint).
//
//   node scripts/stage-compute.mjs        -> .compute-artifact/
//
// Same layout as the Docker image, so the API finds the dashboard (apps/web/dist) and the
// SQL migrations (apps/api/migrations) the way it does everywhere else:
//
//   .compute-artifact/
//     apps/api/dist/index.js      entrypoint (compiled API)
//     apps/api/migrations/*.sql
//     apps/web/dist/              the dashboard
//     node_modules/               production dependencies only, as real folders (no symlinks)
//
// The runtime dependencies are pinned to the exact versions installed here (the ones the
// tests ran against), and installed fresh into the artifact.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, ".compute-artifact");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) {
    console.error(`[stage] "${command} ${args.join(" ")}" failed (exit ${result.status})`);
    process.exit(result.status ?? 1);
  }
}

// 1. Build shared types, the API and the dashboard.
run(npm, ["run", "build"], root);

// 2. Fresh output folder with the compiled app.
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const copy = (from, to) => {
  if (!existsSync(join(root, from))) {
    console.error(`[stage] missing ${from}: the build did not produce it`);
    process.exit(1);
  }
  cpSync(join(root, from), join(out, to), { recursive: true });
};
copy("apps/api/dist", "apps/api/dist");
copy("apps/api/migrations", "apps/api/migrations");
copy("apps/web/dist", "apps/web/dist");

// 3. Production dependencies of the API, pinned to what is installed here.
const apiPackage = JSON.parse(readFileSync(join(root, "apps/api/package.json"), "utf8"));
const dependencies = {};
for (const name of Object.keys(apiPackage.dependencies ?? {})) {
  if (name.startsWith("@wat/")) continue; // workspace types only: nothing of it is needed at runtime
  const installed = join(root, "node_modules", name, "package.json");
  if (!existsSync(installed)) {
    console.error(`[stage] ${name} is not installed: run npm ci first`);
    process.exit(1);
  }
  dependencies[name] = JSON.parse(readFileSync(installed, "utf8")).version;
}
writeFileSync(
  join(out, "package.json"),
  `${JSON.stringify({ name: "whatsapp-tool-runtime", version: "1.0.0", private: true, dependencies }, null, 2)}\n`,
);
run(npm, ["install", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], out);

// Compute only creates a new service version when the uploaded folder differs, and only a new
// version picks up changed project environment variables. A stamp makes every deploy a new version.
writeFileSync(join(out, "build-info.json"), `${JSON.stringify({ stagedAt: new Date().toISOString() })}\n`);

console.log(`[stage] ready: ${out}`);
