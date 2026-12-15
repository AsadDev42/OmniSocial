// Local browser test only: no vendor network, persistent database or credentials.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config/env";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";

async function main() {
  const require = createRequire(import.meta.url);
  const { openDb } = require("../../../../backend/src/db");
  const { createApp } = require("../../../../backend/src/app");
  const config = {
    OMNI_WHATSAPP_WORKSPACE_ID: "1",
    OMNI_WHATSAPP_INSTALLATION_ID: "browser-fixture",
    OMNI_WHATSAPP_SERVICE_KEY: "qa-local-only-not-a-production-key-0000"
  };
  Object.assign(process.env, config, { OMNI_QUIET_LOG: "1", WHATSAPP_MODE: "stub" });
  const repos = createMemoryRepositories();
  const companion = buildApp({ config: loadConfig(), repos, whatsapp: new StubWhatsAppAdapter() });
  const service = createServer(companion.app);
  await new Promise<void>(resolve => service.listen(0, "127.0.0.1", resolve));
  const db = openDb(":memory:");
  const mainApp = createApp(db, {
    jwtSecret: "isolated-inbox-test",
    whatsappInboxEnv: { ...config, OMNI_WHATSAPP_SERVICE_URL: "http://127.0.0.1:" + (service.address() as AddressInfo).port }
  });
  const main = createServer(mainApp);
  await new Promise<void>(resolve => main.listen(0, "127.0.0.1", resolve));
  // Trigger the actual inbound storage path only when the browser has checked the empty state.
  process.stdin.on("data", async () => {
    const from = "15550100123", profileName = "Browser QA contact";
    const chat = await repos.conversations.upsertByWaId(from, profileName);
    await repos.conversations.update(chat.id, { botMuted: true });
    await companion.inbox.handleInbound({
      messageId: "fixture-message", kind: "text", from, profileName,
      body: "<strong>Can I get an update?</strong>", timestamp: Math.floor(Date.now()/1000)
    });
    console.log("INBOX_SEEDED");
  });
  console.log("INBOX_FIXTURE_PORT=" + (main.address() as AddressInfo).port);
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
