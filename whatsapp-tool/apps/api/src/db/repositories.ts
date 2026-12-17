// Repository interfaces for everything the API persists.
// Two implementations exist behind these interfaces:
//   - memory.repositories.ts   (tests, smoke runs, credential-free local dev)
//   - postgres.repositories.ts (production, SQL in apps/api/migrations)
// Selection happens in db/index.ts: Postgres when DATABASE_URL is set,
// in-memory otherwise. Callers (auth, inbox) only see these interfaces.

import type {
  AiAuditEntry,
  AiDraft,
  AiDraftStatus,
  AuditLogEntry,
  Cart,
  CatalogProduct,
  CatalogSyncLog,
  CheckoutSession,
  Contact,
  Conversation,
  KnowledgeEntry,
  LocalOrder,
  LocalOrderStatus,
  MessageStatus,
  PaymentVerificationRecord,
  PaymentVerificationStatus,
  WhatsAppMessage,
} from "@wat/shared";

export interface UserRecord {
  id: string;
  email: string;
  /** scrypt hash (see auth/password.ts). Never the plain password. */
  passwordHash: string;
  role: "owner";
  /** ISO 8601 timestamp. */
  createdAt: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  create(input: { email: string; passwordHash: string }): Promise<UserRecord>;
  count(): Promise<number>;
}

export interface ContactRepository {
  /** Creates the contact when missing; refreshes the display name when given. */
  upsertByWaId(waId: string, displayName?: string): Promise<Contact>;
  findByWaId(waId: string): Promise<Contact | null>;
  list(): Promise<Contact[]>;
}

export type ConversationPatch = Partial<
  Pick<Conversation, "state" | "lastMessageAt" | "unreadCount" | "displayName" | "botMuted">
>;

export type ConversationPageBoundary = Readonly<{ id: string; at: string }>;
export type ConversationPageEntry = Readonly<{ conversation: Conversation; at: string }>;

export interface ConversationRepository {
  /** Creates an "open" conversation for this customer when missing. */
  upsertByWaId(waId: string, displayName?: string): Promise<Conversation>;
  findById(id: string): Promise<Conversation | null>;
  findByWaId(waId: string): Promise<Conversation | null>;
  /** Newest activity first. */
  list(limit?: number): Promise<Conversation[]>;
  /** Newest first, then ascending ID. Preserve the exact sorting instant for the next page. */
  listPage(limit: number, before?: ConversationPageBoundary): Promise<ConversationPageEntry[]>;
  update(id: string, patch: ConversationPatch): Promise<Conversation | null>;
}

export interface MessageRepository {
  /**
   * Inserts the message unless one with the same engine id already exists
   * (webhook retries must never double-store or double-count unread).
   */
  createIfAbsent(message: WhatsAppMessage): Promise<{ message: WhatsAppMessage; created: boolean }>;
  findById(id: string): Promise<WhatsAppMessage | null>;
  /** Oldest first. An optional anchor excludes its row and matches this thread only. */
  listByConversation(conversationId: string, latestLimit?: number, beforeMessageId?: string): Promise<WhatsAppMessage[]>;
  updateStatus(id: string, status: MessageStatus): Promise<WhatsAppMessage | null>;
}

// ---- Phase 3: store repositories -------------------------------------------

export interface ProductRepository {
  /** Inserts or fully replaces the product with the same id. */
  upsert(product: CatalogProduct): Promise<CatalogProduct>;
  findById(id: string): Promise<CatalogProduct | null>;
  /** All products, name order; optionally only ones offered to customers. */
  list(options?: { activeOnly?: boolean }): Promise<CatalogProduct[]>;
  /** Removes every product (used when the owner connects a different store). */
  clear(): Promise<void>;
}

export interface CartRepository {
  findByConversation(conversationId: string): Promise<Cart | null>;
  /** Inserts or fully replaces the cart for its conversation. */
  save(cart: Cart): Promise<Cart>;
}

export interface CheckoutSessionRepository {
  findByConversation(conversationId: string): Promise<CheckoutSession | null>;
  /** Inserts or fully replaces the session for its conversation. */
  save(session: CheckoutSession): Promise<CheckoutSession>;
}

export interface OrderListFilter {
  status?: LocalOrderStatus;
  waId?: string;
}

export interface OrderRepository {
  /** Inserts or fully replaces the order with the same id. */
  save(order: LocalOrder): Promise<LocalOrder>;
  findById(id: string): Promise<LocalOrder | null>;
  /** Newest first, optionally filtered by status and/or customer. */
  list(filter?: OrderListFilter): Promise<LocalOrder[]>;
}

export interface SyncLogRepository {
  add(entry: CatalogSyncLog): Promise<CatalogSyncLog>;
  /** Newest first. */
  list(limit?: number): Promise<CatalogSyncLog[]>;
}

// ---- Phase 4: AI repositories ----------------------------------------------

export interface KnowledgeRepository {
  /** Inserts or fully replaces the entry with the same id. */
  save(entry: KnowledgeEntry): Promise<KnowledgeEntry>;
  findById(id: string): Promise<KnowledgeEntry | null>;
  /** Title order; optionally only entries the assistant may ground on. */
  list(options?: { activeOnly?: boolean }): Promise<KnowledgeEntry[]>;
  delete(id: string): Promise<boolean>;
}

export interface AiDraftListFilter {
  status?: AiDraftStatus;
  conversationId?: string;
}

export interface AiDraftRepository {
  /** Inserts or fully replaces the draft with the same id. */
  save(draft: AiDraft): Promise<AiDraft>;
  findById(id: string): Promise<AiDraft | null>;
  /** Newest first, optionally filtered by status and/or conversation. */
  list(filter?: AiDraftListFilter): Promise<AiDraft[]>;
}

export interface PaymentVerificationListFilter {
  status?: PaymentVerificationStatus;
  waId?: string;
}

export interface PaymentVerificationRepository {
  /** Inserts or fully replaces the record with the same id. */
  save(record: PaymentVerificationRecord): Promise<PaymentVerificationRecord>;
  findById(id: string): Promise<PaymentVerificationRecord | null>;
  /** Newest first, optionally filtered by status and/or customer. */
  list(filter?: PaymentVerificationListFilter): Promise<PaymentVerificationRecord[]>;
}

/** Key/value store for AI behaviour settings (draft mode, auto-send flags). */
export interface AiSettingsRepository {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export interface AiAuditRepository {
  add(entry: AiAuditEntry): Promise<AiAuditEntry>;
  /** Newest first; optionally only entries about one entity. */
  list(filter?: { entityType?: string; entityId?: string; limit?: number }): Promise<AiAuditEntry[]>;
}

// ---- Phase 5: hardening repositories ----------------------------------------

/** Append-only audit of sensitive actions across the whole tool. */
export interface AuditLogRepository {
  add(entry: AuditLogEntry): Promise<AuditLogEntry>;
  /** Newest first, optionally filtered by actor and/or action prefix. */
  list(filter?: { actor?: string; actionPrefix?: string; limit?: number }): Promise<AuditLogEntry[]>;
}

export interface WhatsAppOptOutScope {
  workspaceId: string;
  installationId: string;
  businessAccountId: string;
  destinationPhoneNumberId: string;
  senderWaId: string;
}

export interface WhatsAppOptOutRepository {
  readonly persistence: "postgres" | "memory-fixture";
  /** Preserve the first explicit revocation for this exact bound sender. */
  revoke(scope: WhatsAppOptOutScope, sourceMessageId: string): Promise<void>;
  get(scope: WhatsAppOptOutScope): Promise<{ sourceMessageId: string; revokedAt: string } | null>;
}

export interface Repositories {
  users: UserRepository;
  contacts: ContactRepository;
  conversations: ConversationRepository;
  messages: MessageRepository;
  whatsappOptOuts: WhatsAppOptOutRepository;
  products: ProductRepository;
  carts: CartRepository;
  checkoutSessions: CheckoutSessionRepository;
  orders: OrderRepository;
  syncLog: SyncLogRepository;
  knowledge: KnowledgeRepository;
  drafts: AiDraftRepository;
  paymentVerifications: PaymentVerificationRepository;
  aiSettings: AiSettingsRepository;
  aiAudit: AiAuditRepository;
  auditLog: AuditLogRepository;
  /** Readiness probe: resolves true when the store answers a trivial query. */
  ping(): Promise<boolean>;
  /** Releases underlying resources (Postgres pool). No-op for in-memory. */
  close(): Promise<void>;
}
