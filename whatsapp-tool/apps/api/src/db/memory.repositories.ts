// In-memory repository implementations.
// Used by tests, the smoke script, and local runs without DATABASE_URL.
// Data lives for the lifetime of the process only.

import { randomUUID } from "node:crypto";
import type {
  AiAuditEntry,
  AiDraft,
  AuditLogEntry,
  Cart,
  CatalogProduct,
  CatalogSyncLog,
  CheckoutSession,
  Contact,
  Conversation,
  KnowledgeEntry,
  LocalOrder,
  MessageStatus,
  PaymentVerificationRecord,
  WhatsAppMessage,
} from "@wat/shared";
import type {
  AiAuditRepository,
  AiDraftListFilter,
  AiDraftRepository,
  AiSettingsRepository,
  AuditLogRepository,
  CartRepository,
  CheckoutSessionRepository,
  ContactRepository,
  WhatsAppOptOutRepository,
  WhatsAppOptOutScope,
  ConversationPatch,
  ConversationPageBoundary,
  ConversationPageEntry,
  ConversationRepository,
  KnowledgeRepository,
  MessageRepository,
  OrderListFilter,
  OrderRepository,
  PaymentVerificationListFilter,
  PaymentVerificationRepository,
  ProductRepository,
  Repositories,
  SyncLogRepository,
  UserRecord,
  UserRepository,
} from "./repositories";

const nowIso = (): string => new Date().toISOString();

class MemoryUsers implements UserRepository {
  private readonly byEmail = new Map<string, UserRecord>();

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.byEmail.get(email.toLowerCase()) ?? null;
  }

  async create(input: { email: string; passwordHash: string }): Promise<UserRecord> {
    const email = input.email.toLowerCase();
    const existing = this.byEmail.get(email);
    if (existing) return existing;
    const user: UserRecord = {
      id: randomUUID(),
      email,
      passwordHash: input.passwordHash,
      role: "owner",
      createdAt: nowIso(),
    };
    this.byEmail.set(email, user);
    return user;
  }

  async count(): Promise<number> {
    return this.byEmail.size;
  }
}

class MemoryContacts implements ContactRepository {
  private readonly byWaId = new Map<string, Contact>();

  async upsertByWaId(waId: string, displayName?: string): Promise<Contact> {
    const existing = this.byWaId.get(waId);
    if (existing) {
      if (displayName && displayName !== existing.displayName) {
        existing.displayName = displayName;
        existing.updatedAt = nowIso();
      }
      return { ...existing };
    }
    const contact: Contact = {
      id: randomUUID(),
      waId,
      displayName,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    this.byWaId.set(waId, contact);
    return { ...contact };
  }

  async findByWaId(waId: string): Promise<Contact | null> {
    const contact = this.byWaId.get(waId);
    return contact ? { ...contact } : null;
  }

  async list(): Promise<Contact[]> {
    return [...this.byWaId.values()].map((c) => ({ ...c }));
  }
}

class MemoryConversations implements ConversationRepository {
  private readonly byId = new Map<string, Conversation>();
  private readonly idByWaId = new Map<string, string>();

  async upsertByWaId(waId: string, displayName?: string): Promise<Conversation> {
    const existingId = this.idByWaId.get(waId);
    if (existingId) {
      const existing = this.byId.get(existingId);
      if (existing) {
        if (displayName && displayName !== existing.displayName) {
          existing.displayName = displayName;
        }
        return { ...existing };
      }
    }
    const conversation: Conversation = {
      id: randomUUID(),
      waId,
      displayName,
      state: "open",
      botMuted: false,
      lastMessageAt: nowIso(),
      unreadCount: 0,
    };
    this.byId.set(conversation.id, conversation);
    this.idByWaId.set(waId, conversation.id);
    return { ...conversation };
  }

  async findById(id: string): Promise<Conversation | null> {
    const conversation = this.byId.get(id);
    return conversation ? { ...conversation } : null;
  }

  async findByWaId(waId: string): Promise<Conversation | null> {
    const id = this.idByWaId.get(waId);
    return id ? this.findById(id) : null;
  }

  async list(limit?: number): Promise<Conversation[]> {
    const rows = [...this.byId.values()]
      .map((c) => ({ ...c }))
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt) || a.id.localeCompare(b.id));
    return rows.slice(0, limit);
  }

  async listPage(limit: number, before?: ConversationPageBoundary): Promise<ConversationPageEntry[]> {
    const beforeMs = before ? Date.parse(before.at) : Infinity;
    return [...this.byId.values()].map(conversation => ({ conversation, ms: Date.parse(conversation.lastMessageAt) }))
      .filter(({ conversation, ms }) => ms < beforeMs || (before && ms === beforeMs && conversation.id > before.id))
      .sort((a, b) => b.ms - a.ms || (a.conversation.id < b.conversation.id ? -1 : a.conversation.id > b.conversation.id ? 1 : 0))
      .slice(0, limit)
      .map(({ conversation, ms }) => ({ conversation: { ...conversation }, at: new Date(ms).toISOString() }));
  }

  async update(id: string, patch: ConversationPatch): Promise<Conversation | null> {
    const existing = this.byId.get(id);
    if (!existing) return null;
    Object.assign(existing, patch);
    return { ...existing };
  }
}

class MemoryMessages implements MessageRepository {
  private readonly byId = new Map<string, WhatsAppMessage>();

  async createIfAbsent(
    message: WhatsAppMessage,
  ): Promise<{ message: WhatsAppMessage; created: boolean }> {
    const existing = this.byId.get(message.id);
    if (existing) return { message: { ...existing }, created: false };
    this.byId.set(message.id, { ...message });
    return { message: { ...message }, created: true };
  }

  async findById(id: string): Promise<WhatsAppMessage | null> {
    const message = this.byId.get(id);
    return message ? { ...message } : null;
  }

  async listByConversation(conversationId: string, latestLimit?: number, beforeMessageId?: string): Promise<WhatsAppMessage[]> {
    const rows = [...this.byId.values()]
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const end = beforeMessageId === undefined ? rows.length : rows.findIndex(m => m.id === beforeMessageId);
    if (end < 0) return [];
    return rows.slice(latestLimit === undefined ? 0 : Math.max(0, end - latestLimit), end).map(m => ({ ...m }));
  }

  async updateStatus(id: string, status: MessageStatus): Promise<WhatsAppMessage | null> {
    const existing = this.byId.get(id);
    if (!existing) return null;
    existing.status = status;
    return { ...existing };
  }
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

class MemoryProducts implements ProductRepository {
  private readonly byId = new Map<string, CatalogProduct>();

  async upsert(product: CatalogProduct): Promise<CatalogProduct> {
    this.byId.set(product.id, clone(product));
    return clone(product);
  }

  async findById(id: string): Promise<CatalogProduct | null> {
    const product = this.byId.get(id);
    return product ? clone(product) : null;
  }

  async list(options?: { activeOnly?: boolean }): Promise<CatalogProduct[]> {
    return [...this.byId.values()]
      .filter((p) => (options?.activeOnly ? p.active : true))
      .map(clone)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async clear(): Promise<void> {
    this.byId.clear();
  }
}

class MemoryCarts implements CartRepository {
  private readonly byConversation = new Map<string, Cart>();

  async findByConversation(conversationId: string): Promise<Cart | null> {
    const cart = this.byConversation.get(conversationId);
    return cart ? clone(cart) : null;
  }

  async save(cart: Cart): Promise<Cart> {
    this.byConversation.set(cart.conversationId, clone(cart));
    return clone(cart);
  }
}

class MemoryCheckoutSessions implements CheckoutSessionRepository {
  private readonly byConversation = new Map<string, CheckoutSession>();

  async findByConversation(conversationId: string): Promise<CheckoutSession | null> {
    const session = this.byConversation.get(conversationId);
    return session ? clone(session) : null;
  }

  async save(session: CheckoutSession): Promise<CheckoutSession> {
    this.byConversation.set(session.conversationId, clone(session));
    return clone(session);
  }
}

class MemoryOrders implements OrderRepository {
  private readonly byId = new Map<string, LocalOrder>();

  async save(order: LocalOrder): Promise<LocalOrder> {
    this.byId.set(order.id, clone(order));
    return clone(order);
  }

  async findById(id: string): Promise<LocalOrder | null> {
    const order = this.byId.get(id);
    return order ? clone(order) : null;
  }

  async list(filter?: OrderListFilter): Promise<LocalOrder[]> {
    return [...this.byId.values()]
      .filter((o) => (filter?.status ? o.status === filter.status : true))
      .filter((o) => (filter?.waId ? o.waId === filter.waId : true))
      .map(clone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

class MemorySyncLog implements SyncLogRepository {
  private readonly entries: CatalogSyncLog[] = [];

  async add(entry: CatalogSyncLog): Promise<CatalogSyncLog> {
    this.entries.push(clone(entry));
    return clone(entry);
  }

  async list(limit = 20): Promise<CatalogSyncLog[]> {
    return [...this.entries]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, limit)
      .map(clone);
  }
}

// ---- Phase 4: AI repositories ----------------------------------------------

class MemoryKnowledge implements KnowledgeRepository {
  private readonly byId = new Map<string, KnowledgeEntry>();

  async save(entry: KnowledgeEntry): Promise<KnowledgeEntry> {
    this.byId.set(entry.id, clone(entry));
    return clone(entry);
  }

  async findById(id: string): Promise<KnowledgeEntry | null> {
    const entry = this.byId.get(id);
    return entry ? clone(entry) : null;
  }

  async list(options?: { activeOnly?: boolean }): Promise<KnowledgeEntry[]> {
    return [...this.byId.values()]
      .filter((e) => (options?.activeOnly ? e.active : true))
      .map(clone)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  async delete(id: string): Promise<boolean> {
    return this.byId.delete(id);
  }
}

class MemoryDrafts implements AiDraftRepository {
  private readonly byId = new Map<string, AiDraft>();

  async save(draft: AiDraft): Promise<AiDraft> {
    this.byId.set(draft.id, clone(draft));
    return clone(draft);
  }

  async findById(id: string): Promise<AiDraft | null> {
    const draft = this.byId.get(id);
    return draft ? clone(draft) : null;
  }

  async list(filter?: AiDraftListFilter): Promise<AiDraft[]> {
    return [...this.byId.values()]
      .filter((d) => (filter?.status ? d.status === filter.status : true))
      .filter((d) => (filter?.conversationId ? d.conversationId === filter.conversationId : true))
      .map(clone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

class MemoryPaymentVerifications implements PaymentVerificationRepository {
  private readonly byId = new Map<string, PaymentVerificationRecord>();

  async save(record: PaymentVerificationRecord): Promise<PaymentVerificationRecord> {
    this.byId.set(record.id, clone(record));
    return clone(record);
  }

  async findById(id: string): Promise<PaymentVerificationRecord | null> {
    const record = this.byId.get(id);
    return record ? clone(record) : null;
  }

  async list(filter?: PaymentVerificationListFilter): Promise<PaymentVerificationRecord[]> {
    return [...this.byId.values()]
      .filter((r) => (filter?.status ? r.status === filter.status : true))
      .filter((r) => (filter?.waId ? r.waId === filter.waId : true))
      .map(clone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

class MemoryAiSettings implements AiSettingsRepository {
  private readonly values = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.values.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    this.values.set(key, value);
  }
}

class MemoryAiAudit implements AiAuditRepository {
  private readonly entries: AiAuditEntry[] = [];

  async add(entry: AiAuditEntry): Promise<AiAuditEntry> {
    this.entries.push(clone(entry));
    return clone(entry);
  }

  async list(filter?: {
    entityType?: string;
    entityId?: string;
    limit?: number;
  }): Promise<AiAuditEntry[]> {
    return [...this.entries]
      .filter((e) => (filter?.entityType ? e.entityType === filter.entityType : true))
      .filter((e) => (filter?.entityId ? e.entityId === filter.entityId : true))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, filter?.limit ?? 100)
      .map(clone);
  }
}

class MemoryAuditLog implements AuditLogRepository {
  private readonly entries: AuditLogEntry[] = [];

  async add(entry: AuditLogEntry): Promise<AuditLogEntry> {
    this.entries.push(clone(entry));
    return clone(entry);
  }

  async list(filter?: {
    actor?: string;
    actionPrefix?: string;
    limit?: number;
  }): Promise<AuditLogEntry[]> {
    return [...this.entries]
      .filter((e) => (filter?.actor ? e.actor === filter.actor : true))
      .filter((e) => (filter?.actionPrefix ? e.action.startsWith(filter.actionPrefix) : true))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, filter?.limit ?? 100)
      .map(clone);
  }
}

/** Fixture storage only. The process lifetime bounds this ledger. */
class MemoryWhatsAppOptOuts implements WhatsAppOptOutRepository {
  readonly persistence = "memory-fixture" as const;
  private readonly rows = new Map<string, { sourceMessageId: string; revokedAt: string }>();

  private key(scope: WhatsAppOptOutScope): string {
    return JSON.stringify([scope.workspaceId, scope.installationId, scope.businessAccountId,
      scope.destinationPhoneNumberId, scope.senderWaId]);
  }

  async revoke(scope: WhatsAppOptOutScope, sourceMessageId: string): Promise<void> {
    const key = this.key(scope);
    if (!this.rows.has(key)) this.rows.set(key, { sourceMessageId, revokedAt: new Date().toISOString() });
  }

  async get(scope: WhatsAppOptOutScope) {
    const row = this.rows.get(this.key(scope));
    return row ? { ...row } : null;
  }
}

export function createMemoryRepositories(): Repositories {
  return {
    users: new MemoryUsers(),
    contacts: new MemoryContacts(),
    conversations: new MemoryConversations(),
    messages: new MemoryMessages(),
    whatsappOptOuts: new MemoryWhatsAppOptOuts(),
    products: new MemoryProducts(),
    carts: new MemoryCarts(),
    checkoutSessions: new MemoryCheckoutSessions(),
    orders: new MemoryOrders(),
    syncLog: new MemorySyncLog(),
    knowledge: new MemoryKnowledge(),
    drafts: new MemoryDrafts(),
    paymentVerifications: new MemoryPaymentVerifications(),
    aiSettings: new MemoryAiSettings(),
    aiAudit: new MemoryAiAudit(),
    auditLog: new MemoryAuditLog(),
    async ping(): Promise<boolean> {
      return true;
    },
    async close(): Promise<void> {
      // Nothing to release.
    },
  };
}
