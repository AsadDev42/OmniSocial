// Runtime settings: connect WhatsApp, connect the AI, and edit the business
// details from the dashboard instead of environment variables, and apply them
// to the running server at once (no restart).
//
//   WhatsApp   checked against Meta before it is saved; the live engine is
//              swapped in and a catalogue sync runs straight away
//   AI         checked with a one-line chat request; the live providers are
//              swapped in place
//   Business   store name, delivery fee, payment-check limits
//
// Storage: the settings key/value table. Secrets (access token, app secret, AI
// key) are encrypted with a key derived from JWT_SECRET and are never returned
// to the browser, only "has one" and the last four characters. A value saved
// here wins over the environment; disconnecting falls back to the environment.

import { randomBytes } from "node:crypto";
import type {
  AiSettingsView,
  AutomationMode,
  BusinessSettings,
  CatalogueSyncOutcome,
  SettingSource,
  SettingsSnapshot,
  WhatsAppCheckResult,
  WhatsAppSettingsView,
} from "@wat/shared";
import type { AppConfig } from "../config/env";
import { whatsappConfigured } from "../config/env";
import type { Repositories } from "../db/repositories";
import { HttpError } from "../lib/http-error";
import { createLogger } from "../lib/logger";
import { RemoteFetchError, createSafeFetch, parseStoreUrl } from "../lib/safe-fetch";
import { decryptSecret, encryptSecret } from "../lib/secret-box";
import { recordAudit } from "../ops/audit";
import type { AssistantService } from "../ai/assistant";
import { createAiProviders, type AiProviders } from "../ai/providers";
import type { CatalogService } from "../store/catalog.service";
import type { FetchLike } from "../store/store.backend";
import { CloudApiAdapter } from "../whatsapp/cloud-api.adapter";
import { StubWhatsAppAdapter } from "../whatsapp/stub.adapter";
import type { SwitchableWhatsAppAdapter } from "../whatsapp/switchable.adapter";

const log = createLogger("settings");
const WHATSAPP_KEY = "settings.whatsapp";
const AI_KEY = "settings.ai";
const BUSINESS_KEY = "settings.business";
export const WEBHOOK_PATH = "/webhooks/whatsapp";

interface StoredWhatsApp {
  phoneNumberId: string;
  businessAccountId: string;
  verifyToken: string;
  tokenEnc: string;
  appSecretEnc: string;
  displayPhoneNumber?: string;
  verifiedName?: string;
  connectedAt: string;
}

interface StoredAi {
  baseUrl: string;
  apiKeyEnc: string;
  chatModel: string;
  sttModel: string;
  ttsModel: string;
  ttsVoice: string;
  visionModel: string;
  ocrModel: string;
  connectedAt: string;
}

export interface WhatsAppInput {
  /** Blank keeps the current token. */
  token?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  /** Blank keeps the current secret. */
  appSecret?: string;
  /** Blank keeps the current one, or generates one on first connect. */
  verifyToken?: string;
}

export interface AiInput {
  baseUrl?: string;
  /** Blank keeps the current key. */
  apiKey?: string;
  chatModel?: string;
  sttModel?: string;
  ttsModel?: string;
  ttsVoice?: string;
  visionModel?: string;
  ocrModel?: string;
}

export interface RuntimeSettingsDeps {
  repos: Repositories;
  config: AppConfig;
  whatsapp: SwitchableWhatsAppAdapter;
  /** The shared provider bundle the assistant holds; it is updated in place. */
  providers: AiProviders;
  assistant: AssistantService;
  catalog: CatalogService;
  /** Whether a real (non-test) store is connected. */
  hasRealStore: () => boolean;
  /** Test seams. */
  graphFetch?: typeof fetch;
  aiFetch?: FetchLike;
}

const tail = (secret: string): string | undefined => (secret ? `…${secret.slice(-4)}` : undefined);

function bad(message: string, code = "bad_request"): HttpError {
  return new HttpError(code, 400, message);
}

function num(value: unknown, label: string, min = 0): number {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < min) throw bad(`${label} must be a number of at least ${min}`);
  return n;
}

export class RuntimeSettingsService {
  private source = { whatsapp: "none" as SettingSource, ai: "none" as SettingSource };
  private readonly strictWhatsAppBinding: boolean;
  private stored: { whatsapp: StoredWhatsApp | null; ai: StoredAi | null } = { whatsapp: null, ai: null };
  /** What the environment configured at boot: what "disconnect" goes back to. */
  private readonly env: {
    whatsapp: AppConfig["whatsapp"];
    ai: AppConfig["ai"];
    business: BusinessSettings;
  };

  constructor(private readonly deps: RuntimeSettingsDeps) {
    const { config } = deps;
    this.strictWhatsAppBinding = config.whatsapp.strictWebhookBinding === true;
    this.env = {
      whatsapp: { ...config.whatsapp },
      ai: { ...config.ai },
      business: this.readBusiness(),
    };
    if (whatsappConfigured(config)) this.source.whatsapp = "environment";
    if (config.ai.mode === "http" && config.ai.apiBaseUrl) this.source.ai = "environment";
  }

  // ---- boot ------------------------------------------------------------------

  /** Applies whatever the owner saved from the dashboard. Never throws. */
  async init(): Promise<void> {
    const { repos, config } = this.deps;
    if (!this.strictWhatsAppBinding) {
      try {
        const raw = await repos.aiSettings.get(WHATSAPP_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as StoredWhatsApp;
          this.applyWhatsApp(saved, decryptSecret(saved.tokenEnc, config.jwtSecret), decryptSecret(saved.appSecretEnc, config.jwtSecret));
          log.info("loaded saved WhatsApp connection", { phoneNumberId: saved.phoneNumberId });
        }
      } catch (err) {
        log.warn("saved WhatsApp settings unreadable; using the environment", { error: err });
      }
    }
    try {
      const raw = await repos.aiSettings.get(AI_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as StoredAi;
        this.applyAi(saved, decryptSecret(saved.apiKeyEnc, config.jwtSecret));
        log.info("loaded saved AI connection", { baseUrl: saved.baseUrl });
      }
    } catch (err) {
      log.warn("saved AI settings unreadable; using the environment", { error: err });
    }
    try {
      const raw = await repos.aiSettings.get(BUSINESS_KEY);
      if (raw) this.applyBusiness(JSON.parse(raw) as BusinessSettings);
    } catch (err) {
      log.warn("saved business settings unreadable; using the environment", { error: err });
    }
  }

  // ---- views -----------------------------------------------------------------

  async snapshot(): Promise<SettingsSnapshot> {
    return {
      whatsapp: this.whatsappView(),
      ai: this.aiView(),
      business: this.readBusiness(),
      automation: await this.automation(),
    };
  }

  whatsappView(): WhatsAppSettingsView {
    const { whatsapp } = this.deps.config;
    const stored = this.stored.whatsapp;
    return {
      mode: whatsappConfigured(this.deps.config) ? "live" : "test",
      source: this.source.whatsapp,
      phoneNumberId: this.strictWhatsAppBinding ? "" : whatsapp.phoneNumberId,
      businessAccountId: this.strictWhatsAppBinding ? "" : whatsapp.businessAccountId,
      displayPhoneNumber: stored?.displayPhoneNumber,
      verifiedName: stored?.verifiedName,
      hasToken: Boolean(whatsapp.token),
      tokenHint: this.strictWhatsAppBinding ? undefined : tail(whatsapp.token),
      hasAppSecret: Boolean(whatsapp.appSecret),
      verifyToken: this.strictWhatsAppBinding ? "" : whatsapp.verifyToken,
      webhookPath: WEBHOOK_PATH,
      connectedAt: stored?.connectedAt,
    };
  }

  aiView(): AiSettingsView {
    const { ai } = this.deps.config;
    return {
      mode: ai.mode === "http" && ai.apiBaseUrl ? "live" : "test",
      source: this.source.ai,
      baseUrl: ai.apiBaseUrl,
      hasApiKey: Boolean(ai.apiKey),
      keyHint: tail(ai.apiKey),
      chatModel: ai.chatModel,
      sttModel: ai.sttModel,
      ttsModel: ai.ttsModel,
      ttsVoice: ai.ttsVoice,
      visionModel: ai.visionModel,
      ocrModel: ai.ocrModel,
      connectedAt: this.stored.ai?.connectedAt,
    };
  }

  // ---- WhatsApp --------------------------------------------------------------

  private requireWhatsAppDashboardSettings(): void {
    if (this.strictWhatsAppBinding) {
      throw new HttpError("whatsapp_binding_locked", 409, "WhatsApp strict staging settings are managed on the server.");
    }
  }

  /** Asks Meta whether this token can see this phone number. Nothing is saved. */
  async checkWhatsApp(input: Pick<WhatsAppInput, "token" | "phoneNumberId">): Promise<WhatsAppCheckResult> {
    this.requireWhatsAppDashboardSettings();
    const { config } = this.deps;
    const token = (input.token ?? "").trim() || config.whatsapp.token;
    const phoneNumberId = (input.phoneNumberId ?? "").trim() || config.whatsapp.phoneNumberId;
    if (!token) throw bad("Enter the access token first");
    if (!/^\d{5,25}$/.test(phoneNumberId)) {
      throw bad("Phone number ID must be digits only. Copy the 'Phone number ID', not the phone number itself.");
    }
    const url = `https://graph.facebook.com/${config.whatsapp.graphVersion}/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating`;
    let res: Response;
    try {
      res = await (this.deps.graphFetch ?? fetch)(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new HttpError("whatsapp_unreachable", 502, "Could not reach Meta (graph.facebook.com). Check the internet connection and try again.");
    }
    const body = (await res.json().catch(() => ({}))) as {
      display_phone_number?: string;
      verified_name?: string;
      quality_rating?: string;
      error?: { message?: string; code?: number };
    };
    if (!res.ok) {
      const code = body.error?.code;
      if (code === 190) {
        throw new HttpError("whatsapp_token_rejected", 422, "Meta rejected this access token (wrong or expired). Create a permanent token in Meta and paste it again.");
      }
      if (code === 100 || res.status === 400 || res.status === 404) {
        throw new HttpError("whatsapp_number_not_found", 422, "Meta could not find that Phone number ID for this token. Copy the 'Phone number ID' from WhatsApp → API Setup.");
      }
      throw new HttpError("whatsapp_check_failed", 422, `Meta said: ${(body.error?.message ?? `HTTP ${res.status}`).slice(0, 200)}`);
    }
    return {
      displayPhoneNumber: body.display_phone_number ?? "",
      verifiedName: body.verified_name ?? "",
      qualityRating: body.quality_rating,
    };
  }

  /** Checks, saves (encrypted), goes live, and pulls the catalogue from the store. */
  async connectWhatsApp(input: WhatsAppInput): Promise<{ whatsapp: WhatsAppSettingsView; catalogue: CatalogueSyncOutcome }> {
    this.requireWhatsAppDashboardSettings();
    const { config, repos } = this.deps;
    const token = (input.token ?? "").trim() || config.whatsapp.token;
    const phoneNumberId = (input.phoneNumberId ?? "").trim() || config.whatsapp.phoneNumberId;
    const businessAccountId = (input.businessAccountId ?? config.whatsapp.businessAccountId).trim();
    const appSecret = (input.appSecret ?? "").trim() || config.whatsapp.appSecret;
    const verifyToken =
      (input.verifyToken ?? "").trim() || config.whatsapp.verifyToken || randomBytes(18).toString("base64url");

    if (token.length < 20 || /\s/.test(token)) throw bad("The access token looks too short. Paste the whole token from Meta.");
    if (!/^\d{5,25}$/.test(phoneNumberId)) throw bad("Phone number ID must be digits only.");
    if (businessAccountId && !/^\d{5,25}$/.test(businessAccountId)) throw bad("Business account ID must be digits only (or leave it empty).");
    if (!appSecret) throw bad("Enter the App secret: without it incoming WhatsApp messages cannot be verified.");
    if (appSecret.length < 16 || /\s/.test(appSecret)) throw bad("The App secret looks wrong. Copy it from Meta → App settings → Basic.");
    if (!/^[A-Za-z0-9_-]{8,100}$/.test(verifyToken)) throw bad("Verify token must be 8-100 letters, digits, - or _.");

    const checked = await this.checkWhatsApp({ token, phoneNumberId });

    const saved: StoredWhatsApp = {
      phoneNumberId,
      businessAccountId,
      verifyToken,
      tokenEnc: encryptSecret(token, config.jwtSecret),
      appSecretEnc: encryptSecret(appSecret, config.jwtSecret),
      displayPhoneNumber: checked.displayPhoneNumber || undefined,
      verifiedName: checked.verifiedName || undefined,
      connectedAt: new Date().toISOString(),
    };
    await repos.aiSettings.set(WHATSAPP_KEY, JSON.stringify(saved));
    this.applyWhatsApp(saved, token, appSecret);
    recordAudit(repos, {
      actor: "owner",
      action: "settings.whatsapp_connected",
      entityType: "settings",
      entityId: "whatsapp",
      detail: `Connected WhatsApp number ${checked.displayPhoneNumber || phoneNumberId}`,
    });
    return { whatsapp: this.whatsappView(), catalogue: await this.syncCatalogue() };
  }

  /** Forgets the dashboard connection and goes back to the environment (or the test engine). */
  async disconnectWhatsApp(): Promise<WhatsAppSettingsView> {
    this.requireWhatsAppDashboardSettings();
    const { config, repos, whatsapp } = this.deps;
    await repos.aiSettings.set(WHATSAPP_KEY, "");
    this.stored.whatsapp = null;
    Object.assign(config.whatsapp, this.env.whatsapp);
    this.source.whatsapp = whatsappConfigured(config) ? "environment" : "none";
    whatsapp.swap(whatsappConfigured(config) ? new CloudApiAdapter(config) : new StubWhatsAppAdapter(config.whatsapp.verifyToken, config.isProduction));
    recordAudit(repos, {
      actor: "owner",
      action: "settings.whatsapp_disconnected",
      entityType: "settings",
      entityId: "whatsapp",
      detail: "Disconnected the WhatsApp number",
    });
    return this.whatsappView();
  }

  private applyWhatsApp(saved: StoredWhatsApp, token: string, appSecret: string): void {
    const { config, whatsapp } = this.deps;
    Object.assign(config.whatsapp, {
      token,
      appSecret,
      phoneNumberId: saved.phoneNumberId,
      businessAccountId: saved.businessAccountId,
      verifyToken: saved.verifyToken,
    });
    this.stored.whatsapp = saved;
    this.source.whatsapp = "dashboard";
    whatsapp.swap(new CloudApiAdapter(config));
  }

  /** Runs when a number connects: pull the store's products so chats can sell at once. */
  private async syncCatalogue(): Promise<CatalogueSyncOutcome> {
    if (!this.deps.hasRealStore()) return { ran: false, productsUpserted: 0, productsSeen: 0, errors: [] };
    const sync = await this.deps.catalog.sync();
    return { ran: true, productsUpserted: sync.productsUpserted, productsSeen: sync.productsSeen, errors: sync.errors };
  }

  // ---- AI --------------------------------------------------------------------

  private aiTarget(input: AiInput) {
    const { ai } = this.deps.config;
    const rawUrl = (input.baseUrl ?? "").trim() || ai.apiBaseUrl;
    if (!rawUrl) throw bad("Enter the AI provider's address, for example https://api.openai.com/v1");
    let baseUrl: string;
    try {
      baseUrl = parseStoreUrl(rawUrl).toString().replace(/\/+$/, "");
    } catch (err) {
      throw bad(err instanceof Error ? err.message : "That address is not valid");
    }
    const apiKey = (input.apiKey ?? "").trim() || ai.apiKey;
    if (apiKey.length < 8 || /\s/.test(apiKey)) throw bad("Enter the AI provider's API key");
    const text = (value: string | undefined, fallback: string, label: string): string => {
      const v = (value ?? "").trim() || fallback;
      if (v.length > 100 || /\s/.test(v)) throw bad(`${label} looks wrong`);
      return v;
    };
    return {
      baseUrl,
      apiKey,
      chatModel: text(input.chatModel, ai.chatModel, "Chat model"),
      sttModel: text(input.sttModel, ai.sttModel, "Speech-to-text model"),
      ttsModel: text(input.ttsModel, ai.ttsModel, "Text-to-speech model"),
      ttsVoice: text(input.ttsVoice, ai.ttsVoice, "Voice"),
      visionModel: text(input.visionModel, ai.visionModel, "Vision model"),
      ocrModel: text(input.ocrModel, ai.ocrModel, "Payment-reading model"),
    };
  }

  /** Sends a one-line chat request to the provider. Nothing is saved. */
  async checkAi(input: AiInput): Promise<{ reply: string }> {
    const target = this.aiTarget(input);
    const fetchFn =
      this.deps.aiFetch ??
      createSafeFetch({ allowPrivateHosts: this.deps.config.store.allowPrivateHosts ?? false, timeoutMs: 25_000 });
    let res: Awaited<ReturnType<FetchLike>>;
    try {
      res = await fetchFn(`${target.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${target.apiKey}` },
        body: JSON.stringify({
          model: target.chatModel,
          messages: [{ role: "user", content: "Reply with the single word OK." }],
        }),
      });
    } catch (err) {
      if (err instanceof RemoteFetchError) {
        throw new HttpError(`ai_${err.code}`, err.code === "unreachable" ? 502 : 400, err.message);
      }
      throw new HttpError("ai_unreachable", 502, "Could not reach the AI provider");
    }
    if (!res.ok) {
      const status = res.status;
      const message =
        status === 401 || status === 403
          ? "The AI provider rejected the API key."
          : status === 404
            ? "The provider answered 'not found'. Check the address (it usually ends with /v1) and the chat model name."
            : status === 429
              ? "The AI provider says the quota or rate limit is used up. Check the billing on that account."
              : `The AI provider answered HTTP ${status}.`;
      throw new HttpError("ai_check_failed", 422, message);
    }
    const body = (await res.json().catch(() => ({}))) as { choices?: Array<{ message?: { content?: string } }> };
    const reply = body.choices?.[0]?.message?.content;
    if (typeof reply !== "string") {
      throw new HttpError("ai_check_failed", 422, "The address answered, but not like an OpenAI-compatible chat API.");
    }
    return { reply: reply.trim().slice(0, 40) };
  }

  async connectAi(input: AiInput): Promise<AiSettingsView> {
    const { config, repos } = this.deps;
    const target = this.aiTarget(input);
    await this.checkAi({ ...input, ...target });
    const saved: StoredAi = {
      baseUrl: target.baseUrl,
      apiKeyEnc: encryptSecret(target.apiKey, config.jwtSecret),
      chatModel: target.chatModel,
      sttModel: target.sttModel,
      ttsModel: target.ttsModel,
      ttsVoice: target.ttsVoice,
      visionModel: target.visionModel,
      ocrModel: target.ocrModel,
      connectedAt: new Date().toISOString(),
    };
    await repos.aiSettings.set(AI_KEY, JSON.stringify(saved));
    this.applyAi(saved, target.apiKey);
    recordAudit(repos, {
      actor: "owner",
      action: "settings.ai_connected",
      entityType: "settings",
      entityId: "ai",
      detail: `Connected the AI provider ${new URL(saved.baseUrl).hostname} (chat model ${saved.chatModel})`,
    });
    return this.aiView();
  }

  async disconnectAi(): Promise<AiSettingsView> {
    const { config, repos, providers } = this.deps;
    await repos.aiSettings.set(AI_KEY, "");
    this.stored.ai = null;
    Object.assign(config.ai, this.env.ai);
    this.source.ai = config.ai.mode === "http" && config.ai.apiBaseUrl ? "environment" : "none";
    const safeAiFetch =
      this.deps.aiFetch ??
      createSafeFetch({ allowPrivateHosts: config.store.allowPrivateHosts ?? false, timeoutMs: 30_000 });
    Object.assign(providers, createAiProviders(config, safeAiFetch));
    recordAudit(repos, {
      actor: "owner",
      action: "settings.ai_disconnected",
      entityType: "settings",
      entityId: "ai",
      detail: "Disconnected the AI provider",
    });
    return this.aiView();
  }

  private applyAi(saved: StoredAi, apiKey: string): void {
    const { config, providers } = this.deps;
    Object.assign(config.ai, {
      mode: "http",
      apiBaseUrl: saved.baseUrl,
      apiKey,
      chatModel: saved.chatModel,
      sttModel: saved.sttModel,
      ttsModel: saved.ttsModel,
      ttsVoice: saved.ttsVoice,
      visionModel: saved.visionModel,
      ocrModel: saved.ocrModel,
    });
    this.stored.ai = saved;
    this.source.ai = "dashboard";
    const safeAiFetch =
      this.deps.aiFetch ??
      createSafeFetch({ allowPrivateHosts: config.store.allowPrivateHosts ?? false, timeoutMs: 30_000 });
    Object.assign(providers, createAiProviders(config, safeAiFetch));
  }

  // ---- business --------------------------------------------------------------

  readBusiness(): BusinessSettings {
    const { store, ai } = this.deps.config;
    return {
      storeName: store.name,
      deliveryFee: store.deliveryFee,
      freeDeliveryAbove: store.freeDeliveryAbove,
      paymentFreshnessMinutes: ai.paymentFreshnessMinutes,
      amountTolerance: ai.amountTolerance,
    };
  }

  async saveBusiness(input: Partial<Record<keyof BusinessSettings, unknown>>): Promise<BusinessSettings> {
    const current = this.readBusiness();
    const name = typeof input.storeName === "string" ? input.storeName.trim() : current.storeName;
    if (name.length < 1 || name.length > 80) throw bad("Store name must be 1-80 characters");
    const next: BusinessSettings = {
      storeName: name,
      deliveryFee: input.deliveryFee === undefined ? current.deliveryFee : num(input.deliveryFee, "Delivery fee"),
      freeDeliveryAbove:
        input.freeDeliveryAbove === undefined ? current.freeDeliveryAbove : num(input.freeDeliveryAbove, "Free delivery limit"),
      paymentFreshnessMinutes:
        input.paymentFreshnessMinutes === undefined
          ? current.paymentFreshnessMinutes
          : num(input.paymentFreshnessMinutes, "Payment freshness window", 1),
      amountTolerance: input.amountTolerance === undefined ? current.amountTolerance : num(input.amountTolerance, "Amount tolerance"),
    };
    await this.deps.repos.aiSettings.set(BUSINESS_KEY, JSON.stringify(next));
    this.applyBusiness(next);
    recordAudit(this.deps.repos, {
      actor: "owner",
      action: "settings.business_updated",
      entityType: "settings",
      entityId: "business",
      detail: `Store "${next.storeName}", delivery ${next.deliveryFee}, free above ${next.freeDeliveryAbove}`,
    });
    return this.readBusiness();
  }

  private applyBusiness(value: BusinessSettings): void {
    const { config } = this.deps;
    config.store.name = value.storeName;
    config.store.deliveryFee = value.deliveryFee;
    config.store.freeDeliveryAbove = value.freeDeliveryAbove;
    config.ai.paymentFreshnessMinutes = value.paymentFreshnessMinutes;
    config.ai.amountTolerance = value.amountTolerance;
  }

  // ---- automation ------------------------------------------------------------

  async automation(): Promise<{ mode: AutomationMode }> {
    const { assistant } = this.deps;
    const [draftMode, all] = await Promise.all([assistant.getDraftMode(), assistant.getAutoReplyAll()]);
    return { mode: !draftMode && all ? "auto" : "review" };
  }

  async setAutomation(mode: AutomationMode): Promise<{ mode: AutomationMode }> {
    const { assistant, repos } = this.deps;
    await assistant.setDraftMode(mode === "review");
    await assistant.setAutoReplyAll(mode === "auto");
    recordAudit(repos, {
      actor: "owner",
      action: mode === "auto" ? "settings.automation_auto" : "settings.automation_review",
      entityType: "settings",
      entityId: "ai",
      detail:
        mode === "auto"
          ? "The assistant now replies on its own in every chat (payments still need the owner)"
          : "The assistant drafts and the owner approves every reply",
    });
    return this.automation();
  }
}
