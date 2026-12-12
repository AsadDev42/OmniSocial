// Shared types used by both the API (apps/api) and the web dashboard (apps/web).
// Keep this package free of runtime dependencies: types and small constants only.

/** Direction of a WhatsApp message relative to the business number. */
export type MessageDirection = "inbound" | "outbound";

/** Kinds of content a WhatsApp message can carry. */
export type MessageKind =
  | "text"
  | "image"
  | "audio"
  | "video"
  | "document"
  | "sticker"
  | "location"
  | "unknown";

/** Delivery lifecycle of a message, as reported by the Cloud API. */
export type MessageStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "received";

export interface WhatsAppMessage {
  /** Engine message id (wamid for the Cloud API, stub id for the stub engine). */
  id: string;
  conversationId: string;
  direction: MessageDirection;
  kind: MessageKind;
  /** Text body or caption; empty for pure media messages. */
  body: string;
  /** Cloud API media id when the message carries media. */
  mediaId?: string;
  /** MIME type of the attached media, when the engine reports it. */
  mimeType?: string;
  /** Original file name for document messages, when the engine reports it. */
  filename?: string;
  status: MessageStatus;
  /** ISO 8601 timestamp. */
  timestamp: string;
}

/** A customer contact, built from webhook sender data. */
export interface Contact {
  id: string;
  /** Customer WhatsApp id (phone number in international format, digits only). */
  waId: string;
  /** Profile name the customer set in WhatsApp, when reported. */
  displayName?: string;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

export type ConversationState =
  | "open"
  | "awaiting_customer"
  | "awaiting_owner"
  | "ai_handling"
  | "handed_to_owner"
  | "closed";

export interface Conversation {
  id: string;
  /** Customer WhatsApp id (phone number in international format, digits only). */
  waId: string;
  displayName?: string;
  state: ConversationState;
  /**
   * Human-takeover hard stop (Phase 5). When true, ALL automation for this
   * chat is paused: inbound messages are stored and shown to the owner, but
   * neither the checkout flow nor the AI assistant answers. Set when the
   * assistant hands the chat to the owner (or the owner pauses it manually);
   * cleared when the owner replies, or explicitly resumes automation.
   */
  botMuted: boolean;
  /** ISO 8601 timestamp of the most recent message. */
  lastMessageAt: string;
  unreadCount: number;
}

export interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  currency: string;
  sizes: string[];
  inStock: boolean;
  imageUrl?: string;
}

export type OrderStatus =
  | "pending_payment"
  | "payment_claimed"
  | "payment_verified"
  | "created_in_store"
  | "fulfilled"
  | "cancelled";

export interface StoreOrderItem {
  productId: string;
  name: string;
  size?: string;
  quantity: number;
  price: number;
}

export interface StoreOrder {
  id: string;
  /** Order number as shown in the store backend. */
  orderNumber: string;
  customerWaId: string;
  items: StoreOrderItem[];
  total: number;
  currency: string;
  status: OrderStatus;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

/** Result of checking a customer-supplied payment screenshot against store data. */
export interface PaymentVerification {
  orderId?: string;
  /** Amount read from the screenshot, when OCR succeeded. */
  amountDetected?: number;
  /** Transaction time read from the screenshot (ISO 8601), when available. */
  transactionTimeDetected?: string;
  /** True when amount and time match an expected payment closely enough. */
  matchesExpected: boolean;
  /** Human-readable explanation for the owner when a human must decide. */
  note: string;
}

/** A purchasable variant of a catalogue product (for example a size). */
export interface CatalogVariant {
  /** Stock keeping unit, unique within the product. */
  sku: string;
  /** Customer-facing label, for example "38" or "Medium". */
  label: string;
  /** Price for this variant, decimal amount in the product currency. */
  price: number;
  inStock: boolean;
}

/**
 * A product in the tool's local catalogue. The local catalogue is a synced
 * copy of the store backend (the single source of truth); prices are always
 * read from here, never typed into messages by hand.
 */
export interface CatalogProduct {
  id: string;
  name: string;
  description: string;
  /** Base price, decimal amount in `currency`. Variants carry their own. */
  price: number;
  currency: string;
  imageUrl?: string;
  variants: CatalogVariant[];
  inStock: boolean;
  /** Inactive products are kept in the catalogue but never offered in chat. */
  active: boolean;
  category?: string;
  /** ISO 8601 timestamp of the last local write (sync or manual upsert). */
  updatedAt: string;
}

/** One line of a persisted cart. Prices are snapshots from the catalogue. */
export interface CartItem {
  productId: string;
  variantSku?: string;
  /** Product name snapshot at add time. */
  name: string;
  /** Variant label snapshot, when a variant was chosen. */
  variantLabel?: string;
  /** Unit price snapshot from the catalogue at add time. */
  unitPrice: number;
  quantity: number;
}

/** A customer's cart, persisted per conversation across messages and restarts. */
export interface Cart {
  id: string;
  conversationId: string;
  waId: string;
  items: CartItem[];
  /** Currency shared by the items; empty until the first item is added. */
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export type CheckoutState =
  | "browsing"
  | "product"
  | "cart_review"
  | "details_name"
  | "details_address"
  | "confirm"
  | "done";

/** Persisted guided-checkout session for one conversation. */
export interface CheckoutSession {
  id: string;
  conversationId: string;
  waId: string;
  state: CheckoutState;
  /** Product ids in the order they were last listed to the customer. */
  listingIds: string[];
  selectedProductId?: string;
  selectedVariantSku?: string;
  /** Within the "product" state: waiting for a variant pick or a quantity. */
  productStep?: "variant" | "quantity";
  customerName?: string;
  deliveryAddress?: string;
  createdAt: string;
  updatedAt: string;
}

export type LocalOrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export type OrderSource = "whatsapp-flow" | "manual" | "api";

export type OrderPaymentStatus = "unpaid" | "paid";

/** One line of a local order: a full snapshot, prices frozen at order time. */
export interface LocalOrderItem {
  productId: string;
  variantSku?: string;
  name: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderHistoryEntry {
  /** ISO 8601 timestamp. */
  at: string;
  /** What changed, for example "status:pending->confirmed" or "payment:paid". */
  event: string;
  note?: string;
}

/** An order held by the tool (mirrors into the store backend on creation). */
export interface LocalOrder {
  id: string;
  waId: string;
  conversationId?: string;
  customerName: string;
  deliveryAddress?: string;
  items: LocalOrderItem[];
  /** Decimal amounts in `currency`. */
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  status: LocalOrderStatus;
  source: OrderSource;
  paymentStatus: OrderPaymentStatus;
  /** Order id in the store backend, when the backend accepted the order. */
  backendRef?: string;
  /** Why the store backend did not accept the order, when it failed. */
  backendError?: string;
  history: OrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

/** Record of one catalogue sync run against the store backend. */
export interface CatalogSyncLog {
  id: string;
  startedAt: string;
  finishedAt: string;
  /** Where the products came from, for example "fixture" or "http". */
  source: string;
  productsSeen: number;
  productsUpserted: number;
  errors: string[];
}

/** Store platforms the dashboard can connect to by website address. */
export type StorePlatform = "shopify" | "woocommerce" | "custom";

/** The store the tool is currently importing its catalogue from. */
export interface StoreConnectionInfo {
  /** "fixture" = built-in TEST data, "env" = set by STORE_API_BASE_URL, "saved" = connected from the dashboard. */
  source: "fixture" | "env" | "saved";
  platform: StorePlatform | "fixture";
  baseUrl: string;
  storeName: string;
  currency: string;
  /** True when an API key is stored; the key itself is never sent to the browser. */
  hasApiKey: boolean;
  /** Read-only platforms import products but cannot receive orders from the tool. */
  canCreateOrders: boolean;
  /** ISO 8601 timestamp of when the store was connected (saved connections only). */
  connectedAt?: string;
}

/** What a store address looks like before the owner commits to importing it. */
export interface StoreConnectionPreview {
  platform: StorePlatform;
  baseUrl: string;
  storeName: string;
  currency: string;
  /** Best known product count; see `exact`. */
  productCount: number;
  /** False when the count is only what the first page returned. */
  exact: boolean;
  canCreateOrders: boolean;
  sample: Array<{ name: string; price: number; currency: string; imageUrl?: string }>;
}

/** A store FAQ / policy entry the assistant grounds its answers in. */
export interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  /** Lowercase keywords that help retrieval match customer questions. */
  tags: string[];
  /** Inactive entries are kept but never used as grounding context. */
  active: boolean;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

export type AiDraftKind = "text_reply" | "voice_reply" | "photo_match" | "payment_note";

export type AiDraftStatus = "pending" | "sent" | "rejected";

/**
 * A reply the assistant prepared. In draft mode (the default) nothing is
 * sent until the owner approves the draft in the dashboard.
 */
export interface AiDraft {
  id: string;
  conversationId: string;
  waId: string;
  /** Inbound message this draft answers, when known. */
  inReplyToMessageId?: string;
  kind: AiDraftKind;
  /** The reply text (for voice drafts: the text that will be spoken). */
  text: string;
  /** For voice drafts: what the customer's voice note said. */
  transcript?: string;
  /**
   * Grounding problems found by the hallucination firewall, for example
   * "ungrounded_amount:9999". A flagged draft is never auto-sent.
   */
  groundingFlags: string[];
  status: AiDraftStatus;
  /** True when the owner changed the text before approving it. */
  edited: boolean;
  /** Engine message id once the draft has been sent. */
  sentMessageId?: string;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}

export type PaymentVerdict = "match" | "no_match" | "uncertain";

export type PaymentVerificationStatus = "awaiting_owner" | "approved" | "rejected";

/**
 * Full record of one payment-screenshot verification. The AI proposes a
 * verdict; only the owner can approve or reject (human gate, v1 rule), and
 * approval is what marks an order paid or creates one.
 */
export interface PaymentVerificationRecord {
  id: string;
  conversationId: string;
  waId: string;
  /** Inbound message that carried the screenshot, when known. */
  messageId?: string;
  /** WhatsApp media id of the screenshot (dashboard loads it via the inbox). */
  mediaId: string;
  /** Amount read from the screenshot, when OCR found one. */
  amountDetected?: number;
  /** Transaction time read from the screenshot (ISO 8601), when found. */
  transactionTimeDetected?: string;
  senderHint?: string;
  receiverHint?: string;
  /** True when the transaction time is inside the freshness window. */
  fresh: boolean;
  /** The total the payment was compared against (order or cart total). */
  expectedAmount?: number;
  /** Pending order whose total matched, when one did. */
  matchedOrderId?: string;
  /** Order created on approval for a standalone (no prior order) payment. */
  createdOrderId?: string;
  verdict: PaymentVerdict;
  /** Human-readable reasoning behind the verdict, for the owner. */
  verdictNote: string;
  status: PaymentVerificationStatus;
  /** Owner's note recorded with the approve/reject decision. */
  decisionNote?: string;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
  decidedAt?: string;
}

/** One entry in the AI audit log: every pipeline step and owner decision. */
export interface AiAuditEntry {
  id: string;
  /** ISO 8601 timestamp. */
  at: string;
  actor: "ai" | "owner" | "system";
  /** For example "draft.created", "payment.approved", "voice.transcribed". */
  action: string;
  entityType: "draft" | "payment" | "conversation" | "knowledge";
  entityId: string;
  detail: string;
}

/** Provider + behaviour status shown in the dashboard Settings page. */
export interface AiStatus {
  providers: {
    chat: string;
    speechToText: string;
    textToSpeech: string;
    vision: string;
    ocr: string;
  };
  /** Draft mode is the master switch: on means every reply needs approval. */
  draftMode: boolean;
  /** Minutes a payment screenshot stays "fresh" for verification. */
  paymentFreshnessMinutes: number;
  /** Allowed absolute difference when comparing amounts. */
  amountTolerance: number;
  pendingDrafts: number;
  awaitingPayments: number;
}

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  /** ISO 8601 timestamp generated by the server. */
  time: string;
}

/**
 * Readiness view (Phase 5): separates "the process is up" (/health) from
 * "the deployment is actually wired" — which engine answers WhatsApp, which
 * AI providers and store backend are in use, and whether the database
 * answers. `mode` is "live" only when the real Cloud API engine is active;
 * with the stub engine the app is fully functional but not connected to a
 * real WhatsApp number.
 */
export interface ReadinessResponse {
  status: "ready" | "not_ready";
  service: string;
  version: string;
  time: string;
  mode: "live" | "stub";
  checks: {
    database: "ok" | "error" | "memory";
    whatsappEngine: string;
    aiMode: string;
    storeBackend: string;
  };
  /** Boot-time configuration problems worth an operator's attention. */
  configWarnings: string[];
}

/** One entry in the general audit log (Phase 5): sensitive actions system-wide. */
export interface AuditLogEntry {
  id: string;
  /** ISO 8601 timestamp. */
  at: string;
  /** Who acted: the owner, the AI layer, an external caller, or the system. */
  actor: "owner" | "ai" | "system" | "webhook";
  /** For example "auth.login", "order.transition", "settings.draft_mode". */
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
}

/** Operational metrics snapshot (Phase 5), all counted live from the data. */
export interface MetricsResponse {
  time: string;
  uptimeSeconds: number;
  mode: "live" | "stub";
  conversations: { total: number; handedToOwner: number; botMuted: number };
  messages: { total: number; byStatus: Partial<Record<MessageStatus, number>> };
  orders: { total: number; byStatus: Partial<Record<LocalOrderStatus, number>>; unpaid: number };
  ai: { pendingDrafts: number; awaitingPayments: number };
}

/** Standard error envelope returned by the API. */
export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

/** WebSocket event names pushed from the API to the dashboard. */
export type WsEventType =
  | "conversation.updated"
  | "message.created"
  | "message.updated"
  | "order.updated"
  | "draft.created"
  | "draft.updated"
  | "payment.created"
  | "payment.updated"
  | "owner.alert";

export interface WsEvent<T = unknown> {
  type: WsEventType;
  payload: T;
}

// ---- Settings (connect WhatsApp, the AI, the business details) -----------------
// Everything below is what the dashboard Settings page reads and writes. Secrets
// (access token, app secret, API key) are never sent to the browser: only a
// "has one" flag and the last four characters.

/** Where a connection's values come from. */
export type SettingSource = "dashboard" | "environment" | "none";

export interface WhatsAppSettingsView {
  /** "live" = real Cloud API number, "test" = the built-in test engine. */
  mode: "live" | "test";
  source: SettingSource;
  phoneNumberId: string;
  businessAccountId: string;
  /** Shown after a successful connection check, e.g. "+92 300 1234567". */
  displayPhoneNumber?: string;
  verifiedName?: string;
  hasToken: boolean;
  tokenHint?: string;
  hasAppSecret: boolean;
  /** Not a credential for sending; the owner pastes it into Meta's webhook settings. */
  verifyToken: string;
  /** Path of the webhook on this server, e.g. "/webhooks/whatsapp". */
  webhookPath: string;
  connectedAt?: string;
}

export interface WhatsAppCheckResult {
  displayPhoneNumber: string;
  verifiedName: string;
  qualityRating?: string;
}

export interface AiSettingsView {
  /** "live" = a real AI provider, "test" = the built-in demo answers. */
  mode: "live" | "test";
  source: SettingSource;
  baseUrl: string;
  hasApiKey: boolean;
  keyHint?: string;
  chatModel: string;
  sttModel: string;
  ttsModel: string;
  ttsVoice: string;
  visionModel: string;
  ocrModel: string;
  connectedAt?: string;
}

export interface BusinessSettings {
  storeName: string;
  deliveryFee: number;
  freeDeliveryAbove: number;
  /** A payment screenshot counts as fresh inside this many minutes. */
  paymentFreshnessMinutes: number;
  /** Absolute tolerance when comparing a screenshot amount to an order total. */
  amountTolerance: number;
}

/**
 * "review": the assistant drafts and the owner approves every reply.
 * "auto": the assistant sends its own (grounded) replies. Payments are always
 * confirmed by the owner either way.
 */
export type AutomationMode = "review" | "auto";

export interface SettingsSnapshot {
  whatsapp: WhatsAppSettingsView;
  ai: AiSettingsView;
  business: BusinessSettings;
  automation: { mode: AutomationMode };
}

/** Result of the automatic catalogue sync that runs when a number is connected. */
export interface CatalogueSyncOutcome {
  /** False when no real store is connected yet, so there is nothing to pull. */
  ran: boolean;
  productsUpserted: number;
  productsSeen: number;
  errors: string[];
}

// ---- Order actions (confirm / reject / re-confirm / follow up) -----------------

/** Messages the tool can send a customer about their order. */
export type OrderMessageKind = "confirmed" | "rejected" | "reconfirm" | "followup";

export interface OrderMessageOutcome {
  /** False when WhatsApp refused the message (for example outside the 24-hour chat window). */
  sent: boolean;
  /** The text that was (or would have been) sent. */
  text: string;
  error?: string;
}

/** The order after an owner action, and what happened to the customer message. */
export interface OrderActionResult {
  order: LocalOrder;
  message: OrderMessageOutcome | null;
}

// ---- WhatsApp (Meta) catalogue ---------------------------------------------------

/** Where the owner's Meta commerce catalogue stands (nothing secret: it uses the WhatsApp token). */
export interface WhatsAppCatalogView {
  connected: boolean;
  catalogId: string;
  /** The catalogue's name in Meta, as read when it was connected. */
  name?: string;
  /** Where a product's page is; `{id}` is replaced by the product id. */
  productUrlTemplate: string;
  /** What the template is when the owner has not changed it. */
  defaultProductUrlTemplate: string;
  connectedAt?: string;
  publishedCount: number;
  /** False until a WhatsApp number (and so an access token) is connected. */
  whatsappReady: boolean;
  /** The last problem while keeping published products up to date with the store. */
  lastError?: string;
}

/** One store product, with whether it is in the WhatsApp catalogue. */
export interface WhatsAppCatalogProduct {
  id: string;
  name: string;
  price: number;
  currency: string;
  imageUrl?: string;
  inStock: boolean;
  published: boolean;
  publishedAt?: string;
  /** Why it cannot be added right now (for example it has no photo). */
  problem?: string;
}

export interface WhatsAppCatalogCheck {
  name: string;
  productCount: number;
}

/** What happened when products were added to or removed from the catalogue. */
export interface WhatsAppCatalogChange {
  requested: number;
  /** Accepted by Meta (it then takes a few minutes to show up in WhatsApp). */
  sent: number;
  failed: Array<{ productId: string; name: string; reason: string }>;
}

/** Result of connecting a catalogue: the catalogue, and whether it was switched on for the number. */
export interface WhatsAppCatalogConnectResult {
  catalog: WhatsAppCatalogView;
  /** True when the catalogue was made visible in the customers' chats. */
  visibleInChats: boolean;
  /** Why it could not be switched on, when it could not. */
  visibilityNote?: string;
}
