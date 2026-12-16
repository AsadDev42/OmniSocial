import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfig, type AppConfig } from "../src/config/env";
import { CloudApiAdapter } from "../src/whatsapp/cloud-api.adapter";

const TOKEN = "test-token-not-real";

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret",
    owner: { email: "", password: "" },
    whatsapp: {
      token: TOKEN,
      phoneNumberId: "1234567890",
      businessAccountId: "987",
      verifyToken: "verify-me",
      appSecret: "app-secret",
      graphVersion: "v26.0",
    },
    store: { apiBaseUrl: "", apiKey: "", name: "Test Store", deliveryFee: 200, freeDeliveryAbove: 3000 },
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

interface CapturedCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

/** Fake fetch: records calls, answers from the handler, never uses network. */
function fakeFetch(handler: (call: CapturedCall) => { ok?: boolean; status?: number; body: unknown }) {
  const calls: CapturedCall[] = [];
  const fetchFn = (async (url: string | URL, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    let body: unknown = init?.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        // leave as string
      }
    }
    const call: CapturedCall = { url: String(url), method: init?.method ?? "GET", headers, body };
    calls.push(call);
    const reply = handler(call);
    return {
      ok: reply.ok ?? true,
      status: reply.status ?? 200,
      json: async () => reply.body,
      arrayBuffer: async () => new TextEncoder().encode("file-bytes").buffer as ArrayBuffer,
    };
  }) as unknown as typeof fetch;
  return { calls, fetchFn };
}

const okSend = () => ({ body: { messaging_product: "whatsapp", messages: [{ id: "wamid.SENT1" }] } });

describe("CloudApiAdapter payload building", () => {
  it("builds the text payload and auth header", async () => {
    const { calls, fetchFn } = fakeFetch(okSend);
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);
    const result = await adapter.sendText({ to: "923001234567", body: "Hello from the store" });
    expect(result.messageId).toBe("wamid.SENT1");
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://graph.facebook.com/v26.0/1234567890/messages");
    expect(calls[0].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(calls[0].body).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "923001234567",
      type: "text",
      text: { body: "Hello from the store", preview_url: false },
    });
  });

  it("adds the reply context when replying to a message", async () => {
    const { calls, fetchFn } = fakeFetch(okSend);
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);
    await adapter.sendText({ to: "923001234567", body: "Yes, in stock", replyToMessageId: "wamid.IN1" });
    expect((calls[0].body as Record<string, unknown>).context).toEqual({ message_id: "wamid.IN1" });
  });

  it("builds image, document and audio payloads by id and by link", async () => {
    const { calls, fetchFn } = fakeFetch(okSend);
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);

    await adapter.sendImage({ to: "923001234567", mediaId: "media-1", caption: "Our new arrival" });
    expect(calls[0].body).toMatchObject({ type: "image", image: { id: "media-1", caption: "Our new arrival" } });

    await adapter.sendImage({ to: "923001234567", mediaUrl: "https://example.com/p.jpg" });
    expect(calls[1].body).toMatchObject({ type: "image", image: { link: "https://example.com/p.jpg" } });

    await adapter.sendDocument({ to: "923001234567", mediaId: "media-2", filename: "invoice.pdf", caption: "Invoice" });
    expect(calls[2].body).toMatchObject({
      type: "document",
      document: { id: "media-2", filename: "invoice.pdf", caption: "Invoice" },
    });

    await adapter.sendAudio({ to: "923001234567", mediaId: "media-3", voice: true });
    expect(calls[3].body).toMatchObject({ type: "audio", audio: { id: "media-3" } });
  });

  it("builds the template payload with body parameters", async () => {
    const { calls, fetchFn } = fakeFetch(okSend);
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);
    await adapter.sendTemplate({
      to: "923001234567",
      templateName: "order_ready",
      languageCode: "en",
      parameters: ["Candy-1042"],
    });
    expect(calls[0].body).toMatchObject({
      type: "template",
      template: {
        name: "order_ready",
        language: { code: "en" },
        components: [{ type: "body", parameters: [{ type: "text", text: "Candy-1042" }] }],
      },
    });
  });

  it("maps Graph API errors without leaking the token", async () => {
    const { fetchFn } = fakeFetch(() => ({
      ok: false,
      status: 400,
      body: { error: { message: "Invalid OAuth access token", code: 190 } },
    }));
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);
    await expect(adapter.sendText({ to: "923001234567", body: "hi" })).rejects.toThrow(
      /Invalid OAuth access token \(code 190\)/,
    );
    await expect(adapter.sendText({ to: "923001234567", body: "hi" })).rejects.not.toThrow(TOKEN);
  });

  it("resolves media info and downloads media bytes with auth", async () => {
    const { calls, fetchFn } = fakeFetch((call) => {
      if (call.url.endsWith("/media-9")) {
        return { body: { id: "media-9", url: "https://graph.facebook.com/download/media-9", mime_type: "image/jpeg", file_size: 10 } };
      }
      return { body: {} };
    });
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);

    const info = await adapter.getMediaInfo("media-9");
    expect(info).toEqual({
      id: "media-9",
      mimeType: "image/jpeg",
      fileSize: 10,
      downloadUrl: "https://graph.facebook.com/download/media-9",
    });

    const media = await adapter.downloadMedia("media-9");
    expect(media.mimeType).toBe("image/jpeg");
    expect(media.buffer.toString()).toBe("file-bytes");
    // downloadMedia first re-resolves the media info, then fetches the URL.
    expect(calls).toHaveLength(3);
    expect(calls[2].url).toBe("https://graph.facebook.com/download/media-9");
    expect(calls[2].headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("rejects media sends with neither id nor URL", async () => {
    const { fetchFn } = fakeFetch(okSend);
    const adapter = new CloudApiAdapter(makeConfig(), fetchFn);
    await expect(adapter.sendImage({ to: "923001234567" })).rejects.toThrow(/mediaId or mediaUrl/);
  });

  it("verifies webhooks with timing-safe comparison across mismatched lengths and modes", () => {
    const adapter = new CloudApiAdapter(makeConfig());
    expect(adapter.verifyWebhook("subscribe", "verify-me", "chal-1")).toBe("chal-1");
    expect(adapter.verifyWebhook("subscribe", "verify-m", "chal-1")).toBeNull();
    expect(adapter.verifyWebhook("subscribe", "verify-me-extra", "chal-1")).toBeNull();
    expect(adapter.verifyWebhook("subscribe", "", "chal-1")).toBeNull();
    expect(adapter.verifyWebhook("unsubscribe", "verify-me", "chal-1")).toBeNull();
  });

  it("enforces redirect:'error' and caps oversized media streams before buffering into memory", async () => {
    const config = makeConfig();
    config.hardening.mediaMaxBytes = 10;
    let downloadInit: RequestInit | undefined;
    let pulledChunks = 0;
    let cancelled = false;

    const streamFetch = (async (url: string | URL, init?: RequestInit) => {
      if (String(url).includes("graph.facebook.com")) {
        return new Response(
          JSON.stringify({
            id: "media-stream",
            url: "https://lookaside.fbsbx.com/download/media-stream",
            mime_type: "image/jpeg",
            file_size: 5, // lies about size
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      downloadInit = init;
      const body = new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            pulledChunks += 1;
            if (pulledChunks <= 100) {
              controller.enqueue(new Uint8Array(6)); // 2 chunks = 12 bytes > 10-byte cap
            } else {
              controller.close();
            }
          },
          cancel() {
            cancelled = true;
          },
        },
        { highWaterMark: 0 },
      );
      return new Response(body, { status: 200 });
    }) as typeof fetch;

    const adapter = new CloudApiAdapter(config, streamFetch);
    await expect(adapter.downloadMedia("media-stream")).rejects.toThrow(/above the 10-byte limit/);
    expect(downloadInit?.redirect).toBe("error");
    expect(cancelled).toBe(true);
    expect(pulledChunks).toBe(2);

    // Oversized Content-Length header on the download response is rejected before reading the stream
    let clRead = false;
    const clFetch = (async (url: string | URL) => {
      if (String(url).includes("graph.facebook.com")) {
        return new Response(
          JSON.stringify({ id: "media-cl", url: "https://lookaside.fbsbx.com/download/media-cl", mime_type: "image/png" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      const body = new ReadableStream<Uint8Array>(
        {
          pull() {
            clRead = true;
          },
        },
        { highWaterMark: 0 },
      );
      return new Response(body, { status: 200, headers: { "Content-Length": "999" } });
    }) as typeof fetch;
    const clAdapter = new CloudApiAdapter(config, clFetch);
    await expect(clAdapter.downloadMedia("media-cl")).rejects.toThrow(/above the 10-byte limit/);
    expect(clRead).toBe(false);
  });
});

describe("WHATSAPP_GRAPH_VERSION config default", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("defaults to v26.0 when unset and honors explicit env overrides", () => {
    vi.stubEnv("WHATSAPP_GRAPH_VERSION", "");
    expect(loadConfig().whatsapp.graphVersion).toBe("v26.0");

    vi.stubEnv("WHATSAPP_GRAPH_VERSION", "v27.0");
    expect(loadConfig().whatsapp.graphVersion).toBe("v27.0");
  });
});
