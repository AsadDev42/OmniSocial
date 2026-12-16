// Tiny API client for the dashboard. Talks to the API through the Vite dev
// proxy (/api -> localhost:4000, prefix stripped). The JWT lives in
// localStorage; secrets never appear in the browser beyond this token.

import type {
  AiDraft,
  AiSettingsView,
  AiStatus,
  AuditLogEntry,
  AutomationMode,
  BusinessSettings,
  CatalogProduct,
  CatalogSyncLog,
  CatalogueSyncOutcome,
  Conversation,
  KnowledgeEntry,
  LocalOrder,
  LocalOrderStatus,
  MetricsResponse,
  OrderActionResult,
  OrderMessageKind,
  PaymentVerificationRecord,
  ReadinessResponse,
  StoreConnectionInfo,
  StoreConnectionPreview,
  StorePlatform,
  SettingsSnapshot,
  WhatsAppCatalogChange,
  WhatsAppCatalogCheck,
  WhatsAppCatalogConnectResult,
  WhatsAppCatalogProduct,
  WhatsAppCatalogView,
  WhatsAppCheckResult,
  WhatsAppMessage,
  WhatsAppSettingsView,
} from "@wat/shared";

const TOKEN_KEY = "wat.token";
// BASE_URL is "/" in development and "/whatsapp-automation-tool/" in the built dashboard, so
// the API is reached at /api here and at /whatsapp-automation-tool/api behind a website that forwards this path.
const API_BASE = `${import.meta.env.BASE_URL}api`;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & {
    error?: { message?: string };
  };
  if (!res.ok) {
    if (res.status === 401) clearToken();
    throw new ApiError(res.status, data.error?.message ?? `Request failed (${res.status})`);
  }
  return data;
}

export interface LoginResponse {
  token: string;
  user: { id: string; email: string; role: "owner" };
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function listConversations(): Promise<Conversation[]> {
  const data = await apiFetch<{ conversations: Conversation[] }>("/inbox/conversations");
  return data.conversations;
}

export async function listMessages(conversationId: string): Promise<WhatsAppMessage[]> {
  const data = await apiFetch<{ messages: WhatsAppMessage[] }>(
    `/inbox/conversations/${conversationId}/messages`,
  );
  return data.messages;
}

export async function sendMessage(conversationId: string, body: string): Promise<WhatsAppMessage> {
  const data = await apiFetch<{ message: WhatsAppMessage }>(
    `/inbox/conversations/${conversationId}/messages`,
    { method: "POST", body: JSON.stringify({ body }) },
  );
  return data.message;
}

export async function markConversationRead(conversationId: string): Promise<Conversation> {
  const data = await apiFetch<{ conversation: Conversation }>(
    `/inbox/conversations/${conversationId}/read`,
    { method: "POST", body: JSON.stringify({}) },
  );
  return data.conversation;
}

/** Pauses ALL automation for a conversation (owner takeover hard stop). */
export async function muteConversation(conversationId: string): Promise<Conversation> {
  const data = await apiFetch<{ conversation: Conversation }>(
    `/inbox/conversations/${conversationId}/mute`,
    { method: "POST", body: JSON.stringify({}) },
  );
  return data.conversation;
}

/** Hands a conversation back to automation after a takeover. */
export async function unmuteConversation(conversationId: string): Promise<Conversation> {
  const data = await apiFetch<{ conversation: Conversation }>(
    `/inbox/conversations/${conversationId}/unmute`,
    { method: "POST", body: JSON.stringify({}) },
  );
  return data.conversation;
}

// ---- Operations (Phase 5) ---------------------------------------------------

/** Readiness view: live vs stub mode, database state, config warnings. */
export async function getReadiness(): Promise<ReadinessResponse> {
  return apiFetch<ReadinessResponse>("/ready");
}

/** Operational metrics snapshot for the dashboard. */
export async function getMetrics(): Promise<MetricsResponse> {
  return apiFetch<MetricsResponse>("/metrics");
}

/** General audit log (logins, settings, orders, payments), newest first. */
export async function listAudit(limit = 100): Promise<AuditLogEntry[]> {
  const data = await apiFetch<{ entries: AuditLogEntry[] }>(`/audit?limit=${limit}`);
  return data.entries;
}

// ---- Store (Phase 3) --------------------------------------------------------

export async function listCatalogProducts(): Promise<CatalogProduct[]> {
  const data = await apiFetch<{ products: CatalogProduct[] }>("/store/products");
  return data.products;
}

export async function syncCatalog(): Promise<CatalogSyncLog> {
  const data = await apiFetch<{ sync: CatalogSyncLog }>("/store/sync", {
    method: "POST",
    body: JSON.stringify({}),
  });
  return data.sync;
}

/** What the owner types to connect a store from the dashboard. */
export interface StoreConnectionInput {
  url: string;
  /** Only for a custom API; Shopify and WooCommerce need no key. */
  apiKey?: string;
  platform?: StorePlatform;
  currency?: string;
}

export async function getStoreConnection(): Promise<StoreConnectionInfo> {
  const data = await apiFetch<{ connection: StoreConnectionInfo }>("/store/connection");
  return data.connection;
}

/** Probes a store address without saving anything. */
export async function previewStoreConnection(input: StoreConnectionInput): Promise<StoreConnectionPreview> {
  const data = await apiFetch<{ preview: StoreConnectionPreview }>("/store/connection/preview", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.preview;
}

/** Connects the store and replaces the local catalogue with its products. */
export async function connectStore(
  input: StoreConnectionInput,
): Promise<{ connection: StoreConnectionInfo; sync: CatalogSyncLog }> {
  return apiFetch<{ connection: StoreConnectionInfo; sync: CatalogSyncLog }>("/store/connection", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function disconnectStore(): Promise<{ connection: StoreConnectionInfo; sync: CatalogSyncLog }> {
  return apiFetch<{ connection: StoreConnectionInfo; sync: CatalogSyncLog }>("/store/connection", {
    method: "DELETE",
  });
}

export async function listSyncLog(): Promise<CatalogSyncLog[]> {
  const data = await apiFetch<{ entries: CatalogSyncLog[] }>("/store/sync-log");
  return data.entries;
}

export async function listLocalOrders(status?: LocalOrderStatus): Promise<LocalOrder[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await apiFetch<{ orders: LocalOrder[] }>(`/store/orders${query}`);
  return data.orders;
}

export async function transitionOrder(id: string, to: LocalOrderStatus): Promise<LocalOrder> {
  const data = await apiFetch<{ order: LocalOrder }>(`/store/orders/${id}/transition`, {
    method: "POST",
    body: JSON.stringify({ to }),
  });
  return data.order;
}

export async function markOrderPaid(id: string): Promise<LocalOrder> {
  const data = await apiFetch<{ order: LocalOrder }>(`/store/orders/${id}/mark-paid`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return data.order;
}

/** Retries sending the order and its payment to the connected store. */
export async function syncOrderBackend(id: string): Promise<LocalOrder> {
  const data = await apiFetch<{ order: LocalOrder }>(`/store/orders/${id}/sync-backend`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return data.order;
}

/** The default customer messages for an order, to edit before sending. */
export async function getOrderTemplates(id: string): Promise<Record<OrderMessageKind, string>> {
  const data = await apiFetch<{ templates: Record<OrderMessageKind, string> }>(`/store/orders/${id}/templates`);
  return data.templates;
}

/** Confirms a waiting order: it is created in the store and the customer is told. */
export async function confirmOrder(id: string): Promise<OrderActionResult> {
  return apiFetch<OrderActionResult>(`/store/orders/${id}/confirm`, { method: "POST", body: JSON.stringify({}) });
}

/** Rejects a waiting order. It never reaches the store; the customer is told. */
export async function rejectOrder(id: string, reason?: string): Promise<OrderActionResult> {
  return apiFetch<OrderActionResult>(`/store/orders/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason: reason?.trim() || undefined }),
  });
}

/** Sends the customer a re-confirmation request or a follow-up (nothing else changes). */
export async function messageOrderCustomer(
  id: string,
  kind: "reconfirm" | "followup",
  text: string,
): Promise<OrderActionResult> {
  return apiFetch<OrderActionResult>(`/store/orders/${id}/message`, {
    method: "POST",
    body: JSON.stringify({ kind, text }),
  });
}

/** Pulls the statuses changed in the store's admin panel (the server also does this every minute). */
export async function syncOrderStatuses(): Promise<{ checked: number; updated: number }> {
  return apiFetch<{ checked: number; updated: number }>("/store/orders/sync-status", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

/** Downloads the order's PDF invoice and saves it in the browser. */
export async function downloadInvoice(id: string): Promise<void> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/store/orders/${id}/invoice`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    if (res.status === 401) clearToken();
    throw new ApiError(res.status, `Invoice download failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `invoice-${id}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}

// ---- AI assistant (Phase 4) -------------------------------------------------

export async function getAiStatus(): Promise<AiStatus> {
  const data = await apiFetch<{ status: AiStatus }>("/ai/status");
  return data.status;
}

export async function getDraftMode(): Promise<boolean> {
  const data = await apiFetch<{ settings: { draftMode: boolean } }>("/ai/settings");
  return data.settings.draftMode;
}

export async function setDraftMode(on: boolean): Promise<boolean> {
  const data = await apiFetch<{ settings: { draftMode: boolean } }>("/ai/settings", {
    method: "POST",
    body: JSON.stringify({ draftMode: on }),
  });
  return data.settings.draftMode;
}

export async function getConversationAutoSend(conversationId: string): Promise<boolean> {
  const data = await apiFetch<{ settings: { autoSend: boolean } }>(
    `/ai/conversations/${conversationId}/settings`,
  );
  return data.settings.autoSend;
}

export async function setConversationAutoSend(conversationId: string, on: boolean): Promise<boolean> {
  const data = await apiFetch<{ settings: { autoSend: boolean } }>(
    `/ai/conversations/${conversationId}/settings`,
    { method: "POST", body: JSON.stringify({ autoSend: on }) },
  );
  return data.settings.autoSend;
}

export async function listDrafts(filter: {
  status?: AiDraft["status"];
  conversationId?: string;
}): Promise<AiDraft[]> {
  const params = new URLSearchParams();
  if (filter.status) params.set("status", filter.status);
  if (filter.conversationId) params.set("conversationId", filter.conversationId);
  const query = params.toString() ? `?${params.toString()}` : "";
  const data = await apiFetch<{ drafts: AiDraft[] }>(`/ai/drafts${query}`);
  return data.drafts;
}

export async function approveDraft(id: string, text?: string): Promise<AiDraft> {
  const data = await apiFetch<{ draft: AiDraft }>(`/ai/drafts/${id}/approve`, {
    method: "POST",
    body: JSON.stringify(text !== undefined ? { text } : {}),
  });
  return data.draft;
}

export async function rejectDraft(id: string): Promise<AiDraft> {
  const data = await apiFetch<{ draft: AiDraft }>(`/ai/drafts/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return data.draft;
}

export async function listPayments(
  status?: PaymentVerificationRecord["status"],
): Promise<PaymentVerificationRecord[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await apiFetch<{ verifications: PaymentVerificationRecord[] }>(`/ai/payments${query}`);
  return data.verifications;
}

export async function approvePayment(id: string, note?: string): Promise<PaymentVerificationRecord> {
  const data = await apiFetch<{ verification: PaymentVerificationRecord }>(
    `/ai/payments/${id}/approve`,
    { method: "POST", body: JSON.stringify(note ? { note } : {}) },
  );
  return data.verification;
}

export async function rejectPayment(id: string, note?: string): Promise<PaymentVerificationRecord> {
  const data = await apiFetch<{ verification: PaymentVerificationRecord }>(
    `/ai/payments/${id}/reject`,
    { method: "POST", body: JSON.stringify(note ? { note } : {}) },
  );
  return data.verification;
}

export async function listKnowledge(): Promise<KnowledgeEntry[]> {
  const data = await apiFetch<{ entries: KnowledgeEntry[] }>("/ai/knowledge");
  return data.entries;
}

export async function createKnowledge(input: {
  title: string;
  content: string;
  tags: string[];
}): Promise<KnowledgeEntry> {
  const data = await apiFetch<{ entry: KnowledgeEntry }>("/ai/knowledge", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.entry;
}

export async function updateKnowledge(
  id: string,
  patch: Partial<Pick<KnowledgeEntry, "title" | "content" | "tags" | "active">>,
): Promise<KnowledgeEntry> {
  const data = await apiFetch<{ entry: KnowledgeEntry }>(`/ai/knowledge/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  return data.entry;
}

export async function deleteKnowledge(id: string): Promise<void> {
  await apiFetch<{ deleted: boolean }>(`/ai/knowledge/${id}`, { method: "DELETE" });
}

/**
 * Fetches an inbound media file (e.g. a payment screenshot) with the auth
 * token and returns a blob object URL for display. Caller revokes it.
 */
export async function fetchMediaObjectUrl(mediaId: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/inbox/media/${encodeURIComponent(mediaId)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    if (res.status === 401) clearToken();
    throw new ApiError(res.status, `Media fetch failed (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/**
 * WebSocket URL for live inbox events (proxied to the API in dev). The
 * stream carries full message bodies, so it is owner-only. The JWT is sent
 * via Sec-WebSocket-Protocol (see wsProtocols) rather than in the query string.
 */
export function wsUrl(): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws`;
}

/** Subprotocol list carrying the owner JWT without leaking it into URL logs. */
export function wsProtocols(): string[] {
  const token = getToken();
  return token ? ["wat.v1", `wat.auth.${token}`] : ["wat.v1"];
}

// ---- Settings: connect WhatsApp, the AI, business details --------------------

export interface WhatsAppForm {
  /** Blank keeps the saved value. */
  token?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  appSecret?: string;
  verifyToken?: string;
}

export interface AiForm {
  baseUrl?: string;
  /** Blank keeps the saved key. */
  apiKey?: string;
  chatModel?: string;
  sttModel?: string;
  ttsModel?: string;
  ttsVoice?: string;
  visionModel?: string;
  ocrModel?: string;
}

export async function getSettings(): Promise<SettingsSnapshot> {
  const data = await apiFetch<{ settings: SettingsSnapshot }>("/settings");
  return data.settings;
}

/** Asks Meta whether the token and phone number ID work. Saves nothing. */
export async function checkWhatsApp(form: WhatsAppForm): Promise<WhatsAppCheckResult> {
  const data = await apiFetch<{ result: WhatsAppCheckResult }>("/settings/whatsapp/check", {
    method: "POST",
    body: JSON.stringify(form),
  });
  return data.result;
}

/** Checks, saves, goes live and syncs the catalogue from the connected store. */
export async function connectWhatsApp(
  form: WhatsAppForm,
): Promise<{ whatsapp: WhatsAppSettingsView; catalogue: CatalogueSyncOutcome }> {
  return apiFetch("/settings/whatsapp", { method: "PUT", body: JSON.stringify(form) });
}

export async function disconnectWhatsApp(): Promise<WhatsAppSettingsView> {
  const data = await apiFetch<{ whatsapp: WhatsAppSettingsView }>("/settings/whatsapp", { method: "DELETE" });
  return data.whatsapp;
}

// ---- WhatsApp (Meta) catalogue ------------------------------------------------

export interface WhatsAppCatalogState {
  catalog: WhatsAppCatalogView;
  products: WhatsAppCatalogProduct[];
}

/** Which products to add or remove: the ones listed, or all of them. */
export type WhatsAppCatalogSelection = { productIds: string[] } | { all: true };

export async function getWhatsAppCatalog(): Promise<WhatsAppCatalogState> {
  return apiFetch<WhatsAppCatalogState>("/settings/catalog");
}

/** Asks Meta whether the Catalog ID can be read. Saves nothing. */
export async function checkWhatsAppCatalog(catalogId: string): Promise<WhatsAppCatalogCheck> {
  const data = await apiFetch<{ result: WhatsAppCatalogCheck }>("/settings/catalog/check", {
    method: "POST",
    body: JSON.stringify({ catalogId }),
  });
  return data.result;
}

export async function connectWhatsAppCatalog(input: {
  catalogId: string;
  productUrlTemplate?: string;
}): Promise<WhatsAppCatalogConnectResult> {
  return apiFetch<WhatsAppCatalogConnectResult>("/settings/catalog", { method: "PUT", body: JSON.stringify(input) });
}

export async function disconnectWhatsAppCatalog(): Promise<WhatsAppCatalogView> {
  const data = await apiFetch<{ catalog: WhatsAppCatalogView }>("/settings/catalog", { method: "DELETE" });
  return data.catalog;
}

export async function addToWhatsAppCatalog(
  selection: WhatsAppCatalogSelection,
): Promise<WhatsAppCatalogState & { change: WhatsAppCatalogChange }> {
  return apiFetch("/settings/catalog/add", { method: "POST", body: JSON.stringify(selection) });
}

export async function removeFromWhatsAppCatalog(
  selection: WhatsAppCatalogSelection,
): Promise<WhatsAppCatalogState & { change: WhatsAppCatalogChange }> {
  return apiFetch("/settings/catalog/remove", { method: "POST", body: JSON.stringify(selection) });
}

/** Reads what Meta really holds and makes the list match it. */
export async function refreshWhatsAppCatalog(): Promise<WhatsAppCatalogState & { result: { inCatalog: number } }> {
  return apiFetch("/settings/catalog/refresh", { method: "POST", body: JSON.stringify({}) });
}

export async function checkAi(form: AiForm): Promise<{ reply: string }> {
  const data = await apiFetch<{ result: { reply: string } }>("/settings/ai/check", {
    method: "POST",
    body: JSON.stringify(form),
  });
  return data.result;
}

export async function connectAi(form: AiForm): Promise<AiSettingsView> {
  const data = await apiFetch<{ ai: AiSettingsView }>("/settings/ai", { method: "PUT", body: JSON.stringify(form) });
  return data.ai;
}

export async function disconnectAi(): Promise<AiSettingsView> {
  const data = await apiFetch<{ ai: AiSettingsView }>("/settings/ai", { method: "DELETE" });
  return data.ai;
}

export async function saveBusiness(
  form: Partial<Record<keyof BusinessSettings, string | number>>,
): Promise<BusinessSettings> {
  const data = await apiFetch<{ business: BusinessSettings }>("/settings/business", {
    method: "PUT",
    body: JSON.stringify(form),
  });
  return data.business;
}

export async function setAutomationMode(mode: AutomationMode): Promise<AutomationMode> {
  const data = await apiFetch<{ automation: { mode: AutomationMode } }>("/settings/automation", {
    method: "PUT",
    body: JSON.stringify({ mode }),
  });
  return data.automation.mode;
}
