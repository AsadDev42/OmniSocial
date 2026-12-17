// Central configuration. Every value comes from environment variables only.
// No secrets are hardcoded here; missing optional values stay empty strings so
// the skeleton can boot without any real credentials.

export interface AppConfig {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  databaseUrl: string;
  redisUrl: string;
  jwtSecret: string;
  owner: {
    /** Seed account for the single owner login, created on first boot. */
    email: string;
    /** Plain text only in the environment; stored in the DB as a scrypt hash. */
    password: string;
  };
  whatsapp: {
    token: string;
    phoneNumberId: string;
    businessAccountId: string;
    /** Exact-account, environment-locked, record-only staging intake. */
    strictWebhookBinding?: boolean;
    /** Server workspace and installation for the strict opt-out ledger. */
    strictInstallation?: { workspaceId: string; installationId: string };
    verifyToken: string;
    appSecret: string;
    /** Meta Graph API version pinned for all Cloud API calls. */
    graphVersion: string;
  };
  store: {
    apiBaseUrl: string;
    apiKey: string;
    /** Display name printed on invoices and used in chat greetings. */
    name: string;
    /** Flat delivery fee (decimal amount) charged below the free threshold. */
    deliveryFee: number;
    /** Subtotal at or above which delivery is free. */
    freeDeliveryAbove: number;
    /**
     * When false, store addresses entered in the dashboard may not point at
     * localhost / private-network hosts (SSRF guard). Defaults to false in
     * production and true otherwise (STORE_ALLOW_PRIVATE_HOSTS overrides).
     */
    allowPrivateHosts?: boolean;
  };
  ai: {
    /**
     * "fixture" (default) runs deterministic in-process providers so the app,
     * tests and smoke work with zero AI credentials. "http" selects the
     * OpenAI-compatible HTTP providers below.
     */
    mode: "fixture" | "http";
    /** Base URL of an OpenAI-compatible AI API (no trailing slash needed). */
    apiBaseUrl: string;
    /** API key, environment only; never logged, never sent to the browser. */
    apiKey: string;
    chatModel: string;
    sttModel: string;
    ttsModel: string;
    ttsVoice: string;
    visionModel: string;
    ocrModel: string;
    /** A payment screenshot counts as fresh inside this many minutes. */
    paymentFreshnessMinutes: number;
    /** Absolute tolerance when comparing a screenshot amount to a total. */
    amountTolerance: number;
  };
  hardening: {
    /** Login attempts allowed per IP per window (brute-force throttle). */
    loginRateMax: number;
    loginRateWindowMs: number;
    /** Webhook POSTs allowed per IP per window (flood guard, generous). */
    webhookRateMax: number;
    webhookRateWindowMs: number;
    /** General owner-API requests allowed per IP per window. */
    apiRateMax: number;
    apiRateWindowMs: number;
    /** Largest JSON body the API accepts, as an Express body-parser limit. */
    jsonBodyLimit: string;
    /** Inbound media downloads larger than this are refused (bytes). */
    mediaMaxBytes: number;
    /** Milliseconds graceful shutdown waits for in-flight work. */
    shutdownTimeoutMs: number;
    /**
     * Override async post-persistence webhook dispatch (WEBHOOK_ASYNC_PROCESSING).
     * Undefined defaults to true in production or when the live Cloud API adapter is active.
     */
    webhookAsyncProcessing?: boolean;
  };
}

function read(name: string, fallback = ""): string {
  const value = process.env[name];
  return value === undefined || value === "" ? fallback : value;
}

export function loadConfig(): AppConfig {
  const nodeEnv = read("NODE_ENV", "development");
  const strictWebhookBinding = read("WHATSAPP_STRICT_WEBHOOK_BINDING", "false");
  if (!["true", "false"].includes(strictWebhookBinding)) {
    throw new Error("WHATSAPP_STRICT_WEBHOOK_BINDING must be true or false.");
  }
  return {
    port: Number(read("PORT", "4000")),
    nodeEnv,
    isProduction: nodeEnv === "production",
    databaseUrl: read("DATABASE_URL"),
    redisUrl: read("REDIS_URL"),
    jwtSecret: read("JWT_SECRET"),
    owner: {
      email: read("OWNER_EMAIL").trim().toLowerCase(),
      password: read("OWNER_PASSWORD"),
    },
    whatsapp: {
      token: read("WHATSAPP_TOKEN"),
      phoneNumberId: read("WHATSAPP_PHONE_NUMBER_ID"),
      businessAccountId: read("WHATSAPP_BUSINESS_ACCOUNT_ID"),
      strictWebhookBinding: strictWebhookBinding === "true",
      strictInstallation: strictWebhookBinding === "true" ? {
        workspaceId: read("OMNI_WHATSAPP_WORKSPACE_ID"),
        installationId: read("OMNI_WHATSAPP_INSTALLATION_ID"),
      } : undefined,
      verifyToken: read("WHATSAPP_VERIFY_TOKEN"),
      appSecret: read("WHATSAPP_APP_SECRET"),
      graphVersion: read("WHATSAPP_GRAPH_VERSION", "v26.0"),
    },
    store: {
      apiBaseUrl: read("STORE_API_BASE_URL"),
      apiKey: read("STORE_API_KEY"),
      // Test defaults until the real store values are configured; all three
      // are plain settings (not secrets) and can be changed per deployment.
      name: read("STORE_NAME", "Test Store"),
      deliveryFee: Number(read("STORE_DELIVERY_FEE", "200")),
      freeDeliveryAbove: Number(read("STORE_FREE_DELIVERY_ABOVE", "3000")),
      allowPrivateHosts: read("STORE_ALLOW_PRIVATE_HOSTS", nodeEnv === "production" ? "false" : "true") === "true",
    },
    ai: {
      mode: read("AI_PROVIDER_MODE", "fixture") === "http" ? "http" : "fixture",
      apiBaseUrl: read("AI_API_BASE_URL"),
      apiKey: read("AI_API_KEY"),
      chatModel: read("AI_CHAT_MODEL", "gpt-4o-mini"),
      sttModel: read("AI_STT_MODEL", "whisper-1"),
      ttsModel: read("AI_TTS_MODEL", "tts-1"),
      ttsVoice: read("AI_TTS_VOICE", "alloy"),
      visionModel: read("AI_VISION_MODEL", "gpt-4o-mini"),
      ocrModel: read("AI_OCR_MODEL", "gpt-4o-mini"),
      paymentFreshnessMinutes: Number(read("AI_PAYMENT_FRESHNESS_MINUTES", "1440")),
      amountTolerance: Number(read("AI_AMOUNT_TOLERANCE", "0")),
    },
    hardening: {
      loginRateMax: Number(read("RATE_LIMIT_LOGIN_MAX", "10")),
      loginRateWindowMs: Number(read("RATE_LIMIT_LOGIN_WINDOW_MS", "900000")),
      webhookRateMax: Number(read("RATE_LIMIT_WEBHOOK_MAX", "600")),
      webhookRateWindowMs: Number(read("RATE_LIMIT_WEBHOOK_WINDOW_MS", "60000")),
      apiRateMax: Number(read("RATE_LIMIT_API_MAX", "600")),
      apiRateWindowMs: Number(read("RATE_LIMIT_API_WINDOW_MS", "60000")),
      jsonBodyLimit: read("JSON_BODY_LIMIT", "1mb"),
      // 25 MB covers the Cloud API's per-type caps (image 5 MB, audio/video
      // 16 MB) with headroom, while stopping absurd downloads.
      mediaMaxBytes: Number(read("MEDIA_MAX_BYTES", "26214400")),
      shutdownTimeoutMs: Number(read("SHUTDOWN_TIMEOUT_MS", "10000")),
      webhookAsyncProcessing: (() => {
        const raw = read("WEBHOOK_ASYNC_PROCESSING").trim().toLowerCase();
        if (raw === "true" || raw === "1") return true;
        if (raw === "false" || raw === "0") return false;
        return undefined;
      })(),
    },
  };
}

/** True when the minimum WhatsApp values exist for live calls (Phase 2). */
export function whatsappConfigured(config: AppConfig): boolean {
  return Boolean(config.whatsapp.token && config.whatsapp.phoneNumberId);
}
