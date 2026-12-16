// One app, one address: the API server also serves the built dashboard. These
// tests use a tiny fake build folder, not the real one.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp } from "../src/app";
import { DASHBOARD_CSP } from "../src/lib/dashboard";
import { createMemoryRepositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { FixtureStoreBackend } from "../src/store/store.backend";

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret-dashboard",
    owner: { email: "owner@example.com", password: "correct horse battery" },
    whatsapp: { token: "", phoneNumberId: "", businessAccountId: "", verifyToken: "", appSecret: "", graphVersion: "v26.0" },
    store: { apiBaseUrl: "", apiKey: "", name: "Test Store", deliveryFee: 200, freeDeliveryAbove: 3000, allowPrivateHosts: false },
    ai: {
      mode: "fixture",
      apiBaseUrl: "",
      apiKey: "",
      chatModel: "fixture-chat",
      sttModel: "fixture-stt",
      ttsModel: "fixture-tts",
      ttsVoice: "fixture",
      visionModel: "fixture-vision",
      ocrModel: "fixture-ocr",
      paymentFreshnessMinutes: 1440,
      amountTolerance: 0,
    },
    hardening: {
      loginRateMax: 1000,
      loginRateWindowMs: 900000,
      webhookRateMax: 100000,
      webhookRateWindowMs: 60000,
      apiRateMax: 100000,
      apiRateWindowMs: 60000,
      jsonBodyLimit: "1mb",
      mediaMaxBytes: 26214400,
      shutdownTimeoutMs: 10000,
    },
  };
}

async function start(webRoot?: string): Promise<{ server: Server; base: string }> {
  const config = makeConfig();
  const repos = createMemoryRepositories();
  await seedOwner(repos.users, config);
  const built = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos, storeBackend: new FixtureStoreBackend(), webRoot });
  const server = createServer(built.app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

const stop = (server: Server) => new Promise<void>((resolve) => server.close(() => resolve()));

describe("hosted dashboard", () => {
  let dir: string;
  let hosted: { server: Server; base: string };

  beforeAll(async () => {
    dir = mkdtempSync(path.join(tmpdir(), "wat-web-"));
    mkdirSync(path.join(dir, "assets"));
    writeFileSync(path.join(dir, "index.html"), "<!doctype html><title>Dashboard</title><div id=root></div>");
    writeFileSync(path.join(dir, "assets", "app-abc123.js"), "console.log('app')");
    hosted = await start(dir);
  });

  afterAll(async () => {
    await stop(hosted.server);
    rmSync(dir, { recursive: true, force: true });
  });

  const html = { Accept: "text/html" };

  it("serves the page with its own tight policy and never caches it", async () => {
    const res = await fetch(`${hosted.base}/`, { headers: html });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("<title>Dashboard</title>");
    expect(res.headers.get("content-security-policy")).toBe(DASHBOARD_CSP);
    expect(res.headers.get("cache-control")).toBe("no-cache");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(DASHBOARD_CSP).toContain("connect-src 'self' ws: wss:");
    expect(DASHBOARD_CSP).toContain("script-src 'self'");
    expect(DASHBOARD_CSP).toContain("style-src 'self'");
    expect(DASHBOARD_CSP).not.toContain("unsafe-inline");
    expect(DASHBOARD_CSP).not.toContain("unsafe-eval");
  });

  it("serves hashed assets as immutable and answers other browser paths with the page", async () => {
    const asset = await fetch(`${hosted.base}/assets/app-abc123.js`);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(asset.headers.get("content-security-policy")).toBe(DASHBOARD_CSP);

    const deep = await fetch(`${hosted.base}/some/deep/link`, { headers: html });
    expect(deep.status).toBe(200);
    expect(await deep.text()).toContain("<title>Dashboard</title>");
  });

  it("keeps the dashboard's /api prefix and the plain routes both working", async () => {
    const viaPrefix = await fetch(`${hosted.base}/api/ready`);
    const plain = await fetch(`${hosted.base}/ready`);
    expect(viaPrefix.status).toBe(200);
    expect(plain.status).toBe(200);
    expect(((await viaPrefix.json()) as { service: string }).service).toBe("whatsapp-automation-tool-api");

    const login = await fetch(`${hosted.base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    expect(login.status).toBe(200);
    const { token } = (await login.json()) as { token: string };
    const settings = await fetch(`${hosted.base}/api/settings`, { headers: { Authorization: `Bearer ${token}` } });
    expect(settings.status).toBe(200);
    expect(((await settings.json()) as { settings: { whatsapp: { mode: string } } }).settings.whatsapp.mode).toBe("test");
  });

  it("answers under /whatsapp-automation-tool too, which is where candybra.store forwards it", async () => {
    const prefix = "/whatsapp-automation-tool";
    for (const url of [`${prefix}`, `${prefix}/`, `${prefix}/orders`, `${prefix}?x=1`]) {
      const page = await fetch(`${hosted.base}${url}`, { headers: html });
      expect(page.status, url).toBe(200);
      expect(await page.text()).toContain("<title>Dashboard</title>");
    }
    const asset = await fetch(`${hosted.base}${prefix}/assets/app-abc123.js`);
    expect(asset.status).toBe(200);
    expect(await asset.text()).toContain("console.log('app')");

    // The dashboard's API calls and Meta's webhook keep their meaning behind the prefix.
    expect((await fetch(`${hosted.base}${prefix}/api/ready`)).status).toBe(200);
    const login = await fetch(`${hosted.base}${prefix}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    expect(login.status).toBe(200);
    const wrong = await fetch(`${hosted.base}${prefix}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "nope" }),
    });
    expect(wrong.status).toBe(401);
    const webhook = await fetch(
      `${hosted.base}${prefix}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=x&hub.challenge=1`,
      { headers: html },
    );
    expect(webhook.status).toBe(403);

    // Only the exact prefix is special: a longer name does not reach the API's /ready.
    const other = await fetch(`${hosted.base}${prefix}-other/ready`);
    expect(other.headers.get("content-type")).toContain("text/html");
    expect(await other.text()).not.toContain("whatsapp-automation-tool-api");

    // The tool's own root keeps working.
    expect((await fetch(`${hosted.base}/`, { headers: html })).status).toBe(200);
  });

  it("never answers an API address or a missing file with the page", async () => {
    const missingAsset = await fetch(`${hosted.base}/assets/missing.js`, { headers: html });
    expect(missingAsset.status).toBe(404);
    expect(((await missingAsset.json()) as { error: { code: string } }).error.code).toBe("not_found");

    // A browser opening an API path gets the API's answer (here: 401), not the dashboard.
    const apiPath = await fetch(`${hosted.base}/store/products`, { headers: html });
    expect(apiPath.status).toBe(401);
    expect(apiPath.headers.get("content-type")).toContain("application/json");

    // Meta's webhook address is an API address too.
    const webhook = await fetch(`${hosted.base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=x&hub.challenge=1`, {
      headers: html,
    });
    expect(webhook.status).toBe(403);
  });

  it("leaves the API's own strict policy on API responses", async () => {
    const health = await fetch(`${hosted.base}/health`);
    expect(health.status).toBe(200);
    expect(health.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
  });
});

describe("without a dashboard build", () => {
  it("is API-only: no page, no /api prefix", async () => {
    const api = await start();
    try {
      const root = await fetch(`${api.base}/`, { headers: { Accept: "text/html" } });
      expect(root.status).toBe(404);
      expect(((await root.json()) as { error: { code: string } }).error.code).toBe("not_found");
      expect((await fetch(`${api.base}/api/ready`)).status).toBe(404);
      expect((await fetch(`${api.base}/ready`)).status).toBe(200);
    } finally {
      await stop(api.server);
    }
  });
});
