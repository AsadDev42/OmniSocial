import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config/env";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";

const key = "t".repeat(48);
const path = "/internal/omni-inbox/conversations";
const headers = {
  Authorization: `Bearer ${key}`,
  "X-Omni-Workspace-Id": "42",
  "X-Omni-Installation-Id": "fixture",
};

async function run(enabled: boolean, fn: (args: {
  repos: ReturnType<typeof createMemoryRepositories>;
  req: (path: string, headers?: Record<string, string>, method?: string) => Promise<Response>;
}) => Promise<void>) {
  vi.stubEnv("OMNI_WHATSAPP_WORKSPACE_ID", "42");
  vi.stubEnv("OMNI_WHATSAPP_INSTALLATION_ID", enabled ? "fixture" : "");
  vi.stubEnv("OMNI_WHATSAPP_SERVICE_KEY", key);
  const repos = createMemoryRepositories();
  const config = loadConfig();
  const { app } = buildApp({ config, repos, whatsapp: new StubWhatsAppAdapter() });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await fn({ repos, req: (path, supplied = headers, method = "GET") =>
      fetch(base + path, { headers: supplied, method }) });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
}

afterEach(() => vi.unstubAllEnvs());
describe("OmniSocial companion inbox (real HTTP)", () => {
  it("denies disabled, unauthenticated, wrong key and wrong or absent scope", async () => {
    await run(false, async ({ req }) => expect((await req(path)).status).toBe(404));
    await run(true, async ({ req }) => {
      expect((await req(path, {})).status).toBe(401);
      expect((await req(path, { ...headers, Authorization: "Bearer wrong" })).status).toBe(401);
      expect((await req(path, { ...headers, "X-Omni-Workspace-Id": "43" })).status).toBe(403);
      expect((await req(path, { ...headers, "X-Omni-Installation-Id": "" })).status).toBe(403);
      expect((await req("/inbox/conversations")).status).toBe(401);
      expect((await req(path, headers, "POST")).status).toBe(405);
    });
  });

  it("returns only bounded projections of the latest requested thread and no CORS", async () => {
    await run(true, async ({ repos, req }) => {
      const empty = await req(path, { ...headers, Origin: "http://localhost:3000" });
      expect(empty.headers.get("access-control-allow-origin")).toBeNull();
      expect(empty.headers.get("cache-control")).toBe("no-store");
      expect(await empty.json()).toEqual({ conversations: [] });
      expect((await req(`${path}/invalid/messages`)).status).toBe(400);
      expect((await req(`${path}/11111111-1111-1111-1111-111111111111/messages`)).status).toBe(404);
      const { id } = await repos.conversations.upsertByWaId("123456789", "Test customer");
      const other = await repos.conversations.upsertByWaId("876543210", "Other");
      expect(await (await req(`${path}/${id}/messages`)).json()).toEqual({ messages: [] });
      for (let i = 0; i < 102; i++) {
        await repos.messages.createIfAbsent({
          id: `message-${i}`, conversationId: id, direction: "inbound",
          kind: "text", body: "x".repeat(5000), mediaId: "private", filename: "private",
          status: "received", timestamp: new Date(i * 1000).toISOString(),
        });
      }
      await repos.messages.createIfAbsent({
        id: "other", conversationId: other.id, direction: "inbound",
        kind: "text", body: "not this thread", status: "received", timestamp: new Date().toISOString(),
      });
      const { conversations } = await (await req(path)).json();
      expect(conversations).toHaveLength(2);
      expect(conversations.find((row: { id: string }) => row.id === id)).toEqual({
        id, displayName: "Test customer", state: "open", botMuted: false,
        lastMessageAt: expect.any(String), unreadCount: 0,
      });
      const { messages } = await (await req(`${path}/${id}/messages`)).json();
      expect(messages).toHaveLength(100);
      expect(messages[0]).toEqual({
        id: "message-2", conversationId: id, direction: "inbound", kind: "text",
        body: "x".repeat(4096), status: "received", timestamp: new Date(2000).toISOString(),
      });
      expect(messages.at(-1).id).toBe("message-101");
      expect(messages.every((row: { conversationId: string }) => row.conversationId === id)).toBe(true);
    });
  });
});
