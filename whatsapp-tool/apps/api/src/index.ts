// API entrypoint.
// - Configuration is validated BEFORE anything else boots: a bad production
//   configuration (half-configured WhatsApp, missing secrets) fails loudly
//   here instead of degrading silently at runtime.
// - Persistence: PostgreSQL repositories when DATABASE_URL is set (migrations
//   applied at boot), in-memory repositories otherwise.
// - The owner account is seeded from OWNER_EMAIL / OWNER_PASSWORD on boot.
// - WhatsApp engine: the official Cloud API adapter when WHATSAPP_TOKEN and
//   WHATSAPP_PHONE_NUMBER_ID are set, the in-memory stub otherwise, so the
//   app runs end to end anywhere with zero secrets.
// - Shutdown is graceful: SIGINT/SIGTERM stop new connections, wait for
//   in-flight requests up to SHUTDOWN_TIMEOUT_MS, then close the database.

import { existsSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { config as loadDotenv } from "dotenv";
// Local development convenience: load apps/api/.env when it exists (the
// README's setup step). Real environment variables always win (dotenv never
// overrides them), production injects its values directly, and the file is
// git-ignored. Tests and the smoke script build the app without this entry
// point, so they stay hermetic.
loadDotenv({ path: path.resolve(__dirname, "../.env") });
import { loadConfig, whatsappConfigured } from "./config/env";
import { assertValidConfig } from "./config/validate";
import { buildApp } from "./app";
import { CloudApiAdapter } from "./whatsapp/cloud-api.adapter";
import { StubWhatsAppAdapter } from "./whatsapp/stub.adapter";
import { InMemoryQueue } from "./queue/queue";
import { WsHub } from "./ws/ws.server";
import { EventHub } from "./ws/event-hub";
import { closeStores } from "./config/db";
import { createRepositories } from "./db/index";
import { seedOwner } from "./auth/auth.service";
import { logger } from "./lib/logger";

const startedAt = Date.now();

async function main(): Promise<void> {
  const config = loadConfig();
  const validation = assertValidConfig(config);
  for (const warning of validation.warnings) {
    logger.warn("config warning", { warning });
  }

  const repos = await createRepositories(config);
  await seedOwner(repos.users, config);

  const whatsapp = whatsappConfigured(config)
    ? new CloudApiAdapter(config)
    : new StubWhatsAppAdapter(config.whatsapp.verifyToken, config.isProduction);
  const queue = new InMemoryQueue();
  void queue; // Job handlers register here in later phases.

  // The same server also serves the built dashboard when apps/web/dist exists (one
  // app, one public address: what Meta's webhook needs, and what `npm start` from
  // OmniSocial opens). While developing, the Vite dev server serves the dashboard
  // instead; WEB_DIST_DIR points at another folder, and "off" turns this off.
  const webDirEnv = process.env.WEB_DIST_DIR;
  const webDir = webDirEnv === "off" ? "" : webDirEnv || path.resolve(__dirname, "../../web/dist");
  const webRoot = webDir && existsSync(path.join(webDir, "index.html")) ? webDir : undefined;
  if (config.isProduction && !webRoot) {
    logger.warn("dashboard build not found: only the API is served (run `npm run build` first)", { webDir });
  }

  const events = new EventHub();
  const { app, inbox, store, auth, settings, whatsappCatalog, whatsapp: engine } = buildApp({
    config,
    whatsapp,
    repos,
    events,
    startedAt,
    configWarnings: validation.warnings,
    webRoot,
  });

  // What the owner connected from the dashboard (store, WhatsApp number, AI,
  // business details) wins over the environment.
  await store.connection.init();
  await settings.init();
  await whatsappCatalog.init();

  // First boot with an empty local catalogue: pull it from the store backend
  // (the connected store, STORE_API_BASE_URL, or the fixture backend) so the
  // chat flow and dashboard have products immediately. Later syncs are owner
  // triggered via POST /store/sync.
  // A production database never gets the built-in TEST products: they would otherwise be
  // offered to real customers until a store is connected (connecting one imports its products).
  const canSync = !config.isProduction || store.backend.kind !== "fixture";
  if (canSync && (await repos.products.list()).length === 0) {
    const sync = await store.catalog.sync();
    logger.info("initial catalogue sync", {
      source: sync.source,
      upserted: sync.productsUpserted,
      seen: sync.productsSeen,
      errors: sync.errors,
    });
  }

  const server = createServer(app);
  const ws = new WsHub(server, events, {
    verifyToken: (token) => auth.verifyToken(token) !== null,
  });

  server.listen(config.port, () => {
    logger.info("listening", {
      port: config.port,
      env: config.nodeEnv,
      whatsapp: engine.name,
      mode: whatsappConfigured(config) ? "live" : "stub",
      dashboard: Boolean(webRoot),
    });
  });

  // Status changes made in the store's admin panel (shipped, delivered, cancelled,
  // paid) flow back here every minute, so the Orders page and the assistant
  // always see what the store sees. Orders not in a store are not asked about.
  const statusTimer = setInterval(() => void store.statusSync.run(), 60_000);
  statusTimer.unref();
  const firstStatusPass = setTimeout(() => void store.statusSync.run(), 10_000);
  firstStatusPass.unref();

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(statusTimer);
    clearTimeout(firstStatusPass);
    logger.info("shutdown started", { signal });
    // Hard deadline: if connections hang, exit anyway after the timeout.
    const forceExit = setTimeout(() => {
      logger.error("shutdown timed out, forcing exit", {
        timeoutMs: config.hardening.shutdownTimeoutMs,
      });
      process.exit(1);
    }, config.hardening.shutdownTimeoutMs);
    forceExit.unref();
    ws.close();
    server.close(() => {
      const drainBudget = Math.max(1000, config.hardening.shutdownTimeoutMs - 1000);
      void inbox
        .drainPendingHooks(drainBudget)
        .catch(() => false)
        .then(() => Promise.allSettled([repos.close(), closeStores()]))
        .then(() => {
          clearTimeout(forceExit);
          logger.info("shutdown complete");
          process.exit(0);
        })
        .catch(() => process.exit(1));
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  // Last-resort nets: log loudly (with redaction) instead of dying silently.
  process.on("unhandledRejection", (reason) => {
    logger.error("unhandled rejection", { error: reason });
  });
  process.on("uncaughtException", (err) => {
    logger.error("uncaught exception", { error: err });
  });
}

main().catch((err) => {
  logger.error("fatal boot error", { error: err });
  process.exit(1);
});
