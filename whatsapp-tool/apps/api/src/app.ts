// Express app factory. Kept separate from index.ts so tests and the smoke
// script can build the app without opening a port.

import express, { type Express, type NextFunction, type Request, type Response } from "express";
import type { AppConfig } from "./config/env";
import { healthRouter } from "./health/health.routes";
import { AuthService } from "./auth/auth.service";
import { authRouter } from "./auth/auth.routes";
import { whatsappRouter } from "./whatsapp/whatsapp.routes";
import type { WhatsAppAdapter } from "./whatsapp/whatsapp.adapter";
import { SwitchableWhatsAppAdapter } from "./whatsapp/switchable.adapter";
import { RuntimeSettingsService } from "./settings/runtime-settings";
import { settingsRouter } from "./settings/settings.routes";
import { WhatsAppCatalogService } from "./settings/whatsapp-catalog";
import { storeRouter, type StoreServices } from "./store/store.routes";
import {
  SwitchableStoreBackend,
  createStoreBackend,
  type FetchLike,
  type StoreBackendClient,
} from "./store/store.backend";
import { StoreConnectionService } from "./store/store.connection";
import { createSafeFetch } from "./lib/safe-fetch";
import { CatalogService } from "./store/catalog.service";
import { CartService } from "./store/cart.service";
import { OrdersService } from "./store/orders.service";
import { OrderActionsService } from "./store/order-actions";
import { OrderStatusSyncService } from "./store/order-status-sync";
import { CheckoutFlowService } from "./store/checkout.flow";
import type { Repositories } from "./db/repositories";
import { InboxService } from "./inbox/inbox.service";
import { inboxRouter } from "./inbox/inbox.routes";
import { omniInboxRouter } from "./inbox/omni-inbox.routes";
import { EventHub } from "./ws/event-hub";
import { AssistantService } from "./ai/assistant";
import { PaymentsService } from "./ai/payments.service";
import { aiRouter } from "./ai/ai.routes";
import { createAiProviders, type AiProviders } from "./ai/providers";
import { serveDashboard, stripApiPrefix, stripDashboardPrefix } from "./lib/dashboard";
import { createLogger } from "./lib/logger";
import { isHttpError } from "./lib/http-error";
import { createRateLimiter } from "./lib/rate-limit";
import { requestLog } from "./lib/request-log";
import { securityHeaders } from "./lib/security";
import { statusCors } from "./lib/status-cors";
import { createOpsRouter } from "./ops/ops.routes";
import { validateConfig } from "./config/validate";

const log = createLogger("app");

export interface AppDeps {
  config: AppConfig;
  whatsapp: WhatsAppAdapter;
  repos: Repositories;
  /** Test harness only: never enabled by the runtime or environment. */
  allowEphemeralStrictOptOuts?: boolean;
  /**
   * Store backend override (tests, smoke). Defaults to the HTTP backend when
   * STORE_API_BASE_URL is configured, the test fixture backend otherwise.
   */
  storeBackend?: StoreBackendClient;
  /**
   * Fetch used to read store addresses entered in the dashboard (tests).
   * Defaults to the SSRF-guarded fetch.
   */
  storeFetch?: FetchLike;
  /** Event fan-out for dashboard live updates; a fresh hub when not supplied. */
  events?: EventHub;
  /** AI provider bundle override (tests, smoke). Defaults from config. */
  aiProviders?: AiProviders;
  /**
   * Folder of the built dashboard (apps/web/dist). When set, this server also
   * serves the dashboard, so the whole tool runs as one app on one address.
   */
  webRoot?: string;
  /** Test seams for the Settings page's connection checks (Meta Graph API, AI provider). */
  graphFetch?: typeof fetch;
  aiFetch?: FetchLike;
  /** Boot timestamp for /metrics uptime; defaults to app build time. */
  startedAt?: number;
  /** Configuration warnings surfaced by /ready; computed when not supplied. */
  configWarnings?: string[];
  /** Override async post-persistence dispatch on POST /webhooks/whatsapp. */
  webhookAsyncProcessing?: boolean;
}

export interface BuiltApp {
  app: Express;
  auth: AuthService;
  inbox: InboxService;
  events: EventHub;
  store: StoreServices & { backend: StoreBackendClient };
  ai: { assistant: AssistantService; payments: PaymentsService; providers: AiProviders };
  /** Connect WhatsApp / the AI and edit business details at runtime. */
  settings: RuntimeSettingsService;
  /** The catalogue customers browse inside WhatsApp (Meta Commerce). */
  whatsappCatalog: WhatsAppCatalogService;
  /** The WhatsApp engine in use; swapped live when a number is connected. */
  whatsapp: SwitchableWhatsAppAdapter;
}

export function buildApp(deps: AppDeps): BuiltApp {
  const app = express();
  const hardening = deps.config.hardening;
  app.disable("x-powered-by");

  // Phase 5 hardening chain, outermost first: security headers on every
  // response, structured request logging with a correlation id, then body
  // parsing with a size cap. Keep the raw body: webhook signature
  // verification needs the exact bytes Meta signed.
  app.use(securityHeaders(deps.config.isProduction));
  // Behind a host's load balancer the real client address comes in
  // X-Forwarded-For; respect explicit TRUST_PROXY when set, defaulting off unless opted in or hosted.
  const trustProxyEnv = process.env.TRUST_PROXY?.trim().toLowerCase();
  if (trustProxyEnv === "1" || trustProxyEnv === "true") {
    app.set("trust proxy", 1);
  } else if (trustProxyEnv === undefined && deps.config.isProduction && process.env.PORT !== undefined && process.env.TRUST_PROXY !== "0") {
    app.set("trust proxy", 1);
  }
  app.use(requestLog());
  app.use(statusCors());
  // Hosted as one app: the dashboard calls /api/..., the API serves plain routes.
  if (deps.webRoot) {
    app.use(stripDashboardPrefix());
    app.use(stripApiPrefix());
  }
  app.use(
    express.json({
      limit: hardening.jsonBodyLimit,
      verify: (req, _res, buf) => {
        (req as unknown as { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      },
    }),
  );

  const events = deps.events ?? new EventHub();
  const auth = new AuthService(deps.config, deps.repos.users);
  // Everything talks to this wrapper so a number connected from Settings goes
  // live without a restart.
  const whatsapp = new SwitchableWhatsAppAdapter(deps.whatsapp);
  const bootWhatsApp = deps.config.whatsapp.strictWebhookBinding ? {
    ...deps.config.whatsapp, strictInstallation: { ...deps.config.whatsapp.strictInstallation },
  } : undefined;
  const inbox = new InboxService(deps.repos, whatsapp, events);

  // Phase 3 store module: catalogue (synced from the store backend), carts,
  // orders, and the guided checkout flow that consumes inbound messages.
  // The services hold a switchable wrapper so the owner can connect another
  // store from the dashboard; `fallback` is what disconnecting returns to.
  const fallbackBackend = deps.storeBackend ?? createStoreBackend(deps.config);
  const backend = new SwitchableStoreBackend(fallbackBackend);
  const catalog = new CatalogService(deps.repos.products, deps.repos.syncLog, backend);
  const carts = new CartService(deps.repos.carts, deps.repos.products);
  const orders = new OrdersService(deps.repos.orders, deps.repos.products, backend, deps.config, events);
  const checkout = new CheckoutFlowService(
    deps.repos.checkoutSessions,
    catalog,
    carts,
    orders,
    deps.config,
    async (conversationId, body) => {
      await inbox.sendMessage(conversationId, body, { preserveBotMuted: true });
    },
  );
  // Phase 4 AI layer: provider bundle (fixture or HTTP skeleton, selected by
  // config), payment verification, and the grounded assistant.
  const aiFetch = createSafeFetch({
    allowPrivateHosts: deps.config.store.allowPrivateHosts ?? false,
    timeoutMs: 30_000,
  });
  const aiProviders = deps.aiProviders ?? createAiProviders(deps.config, aiFetch);
  // Payment reading must follow the provider bundle when the AI is connected or
  // disconnected from Settings, so it gets a live view instead of a captured one.
  const liveOcr: AiProviders["ocr"] = {
    get kind() {
      return aiProviders.ocr.kind;
    },
    readPaymentScreenshot: (image, mimeType) => aiProviders.ocr.readPaymentScreenshot(image, mimeType),
  };
  const payments = new PaymentsService({
    repos: deps.repos,
    whatsapp,
    ocr: liveOcr,
    orders,
    config: deps.config,
    events,
  });
  const assistant = new AssistantService({
    repos: deps.repos,
    whatsapp,
    inbox,
    providers: aiProviders,
    orders,
    config: deps.config,
    events,
    payments,
  });

  // Orders wait for the owner's confirmation; Automatic mode confirms them
  // right after the customer finishes checkout. Status changes made in the
  // store's admin panel are read back by `statusSync` (run on a timer in index.ts).
  const actions = new OrderActionsService({
    orders,
    inbox,
    repos: deps.repos,
    config: deps.config,
    isAutomatic: async () => !(await assistant.getDraftMode()) && (await assistant.getAutoReplyAll()),
  });
  checkout.setOnOrderPlaced((order) => actions.afterCustomerPlaced(order));
  const statusSync = new OrderStatusSyncService(deps.repos.orders, backend, events);

  // Inbound routing: text goes to the checkout state machine first; anything
  // it does not consume (questions, and every voice note / photo) falls to
  // the AI assistant. Assistant pipelines degrade to drafts and handovers on
  // failure; nothing here may throw into the webhook.
  inbox.setInboundHook(async (event, conversation) => {
    try {
      if (event.kind === "text") {
        const consumed = await checkout.handleMessage(conversation.id, conversation.waId, event.body);
        if (!consumed) await assistant.handleTextMessage(conversation, event);
        return;
      }
      if (event.kind === "audio") {
        await assistant.handleAudioMessage(conversation, event);
        return;
      }
      if (event.kind === "image") {
        await assistant.handleImageMessage(conversation, event);
      }
    } catch (err) {
      log.error("inbound handling failed", { error: err });
    }
  });
  const connection = new StoreConnectionService({
    repos: deps.repos,
    catalog,
    backend,
    fallback: fallbackBackend,
    config: deps.config,
    fetchFn:
      deps.storeFetch ?? createSafeFetch({ allowPrivateHosts: deps.config.store.allowPrivateHosts ?? false }),
  });
  const store: BuiltApp["store"] = { catalog, orders, backend, connection, actions, statusSync };
  const settings = new RuntimeSettingsService({
    repos: deps.repos,
    config: deps.config,
    whatsapp,
    providers: aiProviders,
    assistant,
    catalog,
    hasRealStore: () => connection.info().source !== "fixture",
    graphFetch: deps.graphFetch,
    aiFetch: deps.aiFetch,
  });
  const whatsappCatalog = new WhatsAppCatalogService({
    repos: deps.repos,
    config: deps.config,
    catalog,
    storeInfo: () => connection.info(),
    graphFetch: deps.graphFetch,
  });

  // Rate limits (Phase 5): login is throttled hard against brute force, the
  // webhook has a generous flood guard (Meta bursts are legitimate), and the
  // owner API gets a broad per-IP ceiling.
  const loginLimiter = createRateLimiter({
    name: "login",
    max: hardening.loginRateMax,
    windowMs: hardening.loginRateWindowMs,
  });
  const webhookLimiter = createRateLimiter({
    name: "webhook",
    max: hardening.webhookRateMax,
    windowMs: hardening.webhookRateWindowMs,
  });
  const apiLimiter = createRateLimiter({
    name: "api",
    max: hardening.apiRateMax,
    windowMs: hardening.apiRateWindowMs,
  });

  app.use(healthRouter());
  app.use(
    createOpsRouter({
      config: deps.config,
      repos: deps.repos,
      auth,
      configWarnings: deps.configWarnings ?? validateConfig(deps.config).warnings,
      storeKind: () => backend.kind,
      startedAt: deps.startedAt ?? Date.now(),
    }),
  );
  app.use("/auth/login", loginLimiter);
  app.use("/auth", authRouter(auth, deps.repos));
  app.use("/webhooks", webhookLimiter);
  app.use(
    whatsappRouter(whatsapp, inbox, deps.config.isProduction, {
      asyncProcessing: deps.webhookAsyncProcessing ?? deps.config.hardening.webhookAsyncProcessing,
      strictBinding: bootWhatsApp ? {
        businessAccountId: bootWhatsApp.businessAccountId,
        destinationPhoneNumberId: bootWhatsApp.phoneNumberId,
        workspaceId: bootWhatsApp.strictInstallation.workspaceId ?? "",
        installationId: bootWhatsApp.strictInstallation.installationId ?? "",
        optOuts: deps.repos.whatsappOptOuts,
        isCurrent: () => whatsapp.engine === deps.whatsapp && Boolean(bootWhatsApp.token && bootWhatsApp.appSecret && bootWhatsApp.verifyToken) &&
          (deps.repos.whatsappOptOuts.persistence === "postgres" || deps.allowEphemeralStrictOptOuts === true) &&
          deps.config.whatsapp.businessAccountId === bootWhatsApp.businessAccountId &&
          deps.config.whatsapp.phoneNumberId === bootWhatsApp.phoneNumberId &&
          deps.config.whatsapp.token === bootWhatsApp.token &&
          deps.config.whatsapp.appSecret === bootWhatsApp.appSecret &&
          deps.config.whatsapp.verifyToken === bootWhatsApp.verifyToken &&
          deps.config.whatsapp.strictInstallation?.workspaceId === bootWhatsApp.strictInstallation.workspaceId &&
          deps.config.whatsapp.strictInstallation?.installationId === bootWhatsApp.strictInstallation.installationId,
      } : undefined,
    }),
  ); // serves /webhooks/whatsapp
  app.use("/internal/omni-inbox", apiLimiter, omniInboxRouter(deps.repos, process.env, inbox));
  app.use("/inbox", apiLimiter, inboxRouter(auth, inbox));
  app.use("/store", apiLimiter, storeRouter(auth, store, deps.config, deps.repos));
  app.use("/ai", apiLimiter, aiRouter(auth, assistant, payments, deps.repos));
  app.use("/settings", apiLimiter, settingsRouter(auth, settings, whatsappCatalog));

  if (deps.webRoot) serveDashboard(app, deps.webRoot);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: "not_found", message: "Route not found" } });
  });

  // Central error rendering (Phase 5): typed service errors keep their code
  // and status; body-parser failures become precise 400/413s; anything else
  // is a logged 500 in the standard envelope. Stack traces never leak.
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    const bodyError = err as Error & { type?: string };
    if (bodyError.type === "entity.too.large") {
      res.status(413).json({
        error: { code: "payload_too_large", message: `Request body exceeds the ${hardening.jsonBodyLimit} limit` },
      });
      return;
    }
    if (bodyError.type === "entity.parse.failed" || err instanceof SyntaxError) {
      res.status(400).json({ error: { code: "invalid_json", message: "Request body is not valid JSON" } });
      return;
    }
    if (isHttpError(err)) {
      res.status(err.httpStatus).json({ error: { code: err.code, message: err.message } });
      return;
    }
    log.error("unhandled error", { requestId: req.requestId, path: req.path, error: err });
    res.status(500).json({ error: { code: "internal", message: "Internal server error" } });
  });

  return {
    app,
    auth,
    inbox,
    events,
    store,
    ai: { assistant, payments, providers: aiProviders },
    settings,
    whatsappCatalog,
    whatsapp,
  };
}

export function createApp(deps: AppDeps): Express {
  return buildApp(deps).app;
}
