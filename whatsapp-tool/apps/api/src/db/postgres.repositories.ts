// PostgreSQL repository implementations (production).
// SQL lives here and in apps/api/migrations. Every query is parameterised.
// The executor is any pg-compatible pool, which also lets the test suite run
// this exact code against an emulated Postgres (pg-mem).

import { randomUUID } from "node:crypto";
import type {
  AiAuditEntry,
  AiDraft,
  AuditLogEntry,
  AiDraftKind,
  AiDraftStatus,
  Cart,
  CatalogProduct,
  CatalogSyncLog,
  CatalogVariant,
  CheckoutSession,
  Contact,
  Conversation,
  ConversationState,
  KnowledgeEntry,
  LocalOrder,
  LocalOrderItem,
  LocalOrderStatus,
  MessageDirection,
  MessageKind,
  MessageStatus,
  OrderHistoryEntry,
  OrderPaymentStatus,
  OrderSource,
  PaymentVerdict,
  PaymentVerificationRecord,
  PaymentVerificationStatus,
  WhatsAppMessage,
} from "@wat/shared";
import type { SqlExecutor } from "./migrate";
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

type Row = Record<string, unknown>;

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return new Date(value).toISOString();
  return new Date().toISOString();
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function mapUser(row: Row): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: "owner",
    createdAt: toIso(row.created_at),
  };
}

function mapContact(row: Row): Contact {
  return {
    id: String(row.id),
    waId: String(row.wa_id),
    displayName: optionalString(row.display_name),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapConversation(row: Row): Conversation {
  return {
    id: String(row.id),
    waId: String(row.wa_id),
    displayName: optionalString(row.display_name),
    state: String(row.state) as ConversationState,
    botMuted: row.bot_muted === true || row.bot_muted === "t",
    lastMessageAt: toIso(row.last_message_at),
    unreadCount: Number(row.unread_count ?? 0),
  };
}

function mapMessage(row: Row): WhatsAppMessage {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    direction: String(row.direction) as MessageDirection,
    kind: String(row.kind) as MessageKind,
    body: String(row.body ?? ""),
    mediaId: optionalString(row.media_id),
    mimeType: optionalString(row.mime_type),
    filename: optionalString(row.filename),
    status: String(row.status) as MessageStatus,
    timestamp: toIso(row.created_at),
  };
}

class PgUsers implements UserRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const { rows } = await this.exec.query(
      "SELECT id, email, password_hash, role, created_at FROM users WHERE email = $1",
      [email.toLowerCase()],
    );
    return rows.length > 0 ? mapUser(rows[0]) : null;
  }

  async create(input: { email: string; passwordHash: string }): Promise<UserRecord> {
    const { rows } = await this.exec.query(
      `INSERT INTO users (id, email, password_hash, role)
       VALUES ($1, $2, $3, 'owner')
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, password_hash, role, created_at`,
      [randomUUID(), input.email.toLowerCase(), input.passwordHash],
    );
    if (rows.length > 0) return mapUser(rows[0]);
    const existing = await this.findByEmail(input.email);
    if (!existing) throw new Error("user create failed");
    return existing;
  }

  async count(): Promise<number> {
    const { rows } = await this.exec.query<{ count: string | number }>(
      "SELECT COUNT(*) AS count FROM users",
    );
    return Number(rows[0]?.count ?? 0);
  }
}

class PgContacts implements ContactRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async upsertByWaId(waId: string, displayName?: string): Promise<Contact> {
    const { rows } = await this.exec.query(
      `INSERT INTO contacts (id, wa_id, display_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (wa_id) DO UPDATE
         SET display_name = COALESCE(EXCLUDED.display_name, contacts.display_name),
             updated_at = now()
       RETURNING id, wa_id, display_name, created_at, updated_at`,
      [randomUUID(), waId, displayName ?? null],
    );
    return mapContact(rows[0]);
  }

  async findByWaId(waId: string): Promise<Contact | null> {
    const { rows } = await this.exec.query(
      "SELECT id, wa_id, display_name, created_at, updated_at FROM contacts WHERE wa_id = $1",
      [waId],
    );
    return rows.length > 0 ? mapContact(rows[0]) : null;
  }

  async list(): Promise<Contact[]> {
    const { rows } = await this.exec.query(
      "SELECT id, wa_id, display_name, created_at, updated_at FROM contacts ORDER BY updated_at DESC",
    );
    return rows.map(mapContact);
  }
}

class PgConversations implements ConversationRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async upsertByWaId(waId: string, displayName?: string): Promise<Conversation> {
    const { rows } = await this.exec.query(
      `INSERT INTO conversations (id, wa_id, display_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (wa_id) DO UPDATE
         SET display_name = COALESCE(EXCLUDED.display_name, conversations.display_name)
       RETURNING id, wa_id, display_name, state, bot_muted, last_message_at, unread_count`,
      [randomUUID(), waId, displayName ?? null],
    );
    return mapConversation(rows[0]);
  }

  async findById(id: string): Promise<Conversation | null> {
    const { rows } = await this.exec.query(
      `SELECT id, wa_id, display_name, state, bot_muted, last_message_at, unread_count
       FROM conversations WHERE id = $1`,
      [id],
    );
    return rows.length > 0 ? mapConversation(rows[0]) : null;
  }

  async findByWaId(waId: string): Promise<Conversation | null> {
    const { rows } = await this.exec.query(
      `SELECT id, wa_id, display_name, state, bot_muted, last_message_at, unread_count
       FROM conversations WHERE wa_id = $1`,
      [waId],
    );
    return rows.length > 0 ? mapConversation(rows[0]) : null;
  }

  async list(limit?: number): Promise<Conversation[]> {
    const { rows } = await this.exec.query(
      `SELECT id, wa_id, display_name, state, bot_muted, last_message_at, unread_count
       FROM conversations ORDER BY last_message_at DESC, id ASC LIMIT $1`,
      [limit ?? null],
    );
    return rows.map(mapConversation);
  }

  async listPage(limit: number, before?: ConversationPageBoundary): Promise<ConversationPageEntry[]> {
    const { rows } = await this.exec.query(
      `SELECT id, wa_id, display_name, state, bot_muted, last_message_at, unread_count,
              to_char(last_message_at, 'YYYY-MM-DD"T"HH24:MI:SS.USTZH:TZM') AS boundary_at
       FROM conversations
       ${before ? "WHERE last_message_at < $2::timestamptz OR (last_message_at = $2::timestamptz AND id > $3)" : ""}
       ORDER BY last_message_at DESC, id ASC LIMIT $1`,
      before ? [limit, before.at, before.id] : [limit],
    );
    // Date objects only keep milliseconds; cursors use the database's full timestamp.
    return rows.map(row => ({ conversation: mapConversation(row), at: String(row.boundary_at) }));
  }

  async update(id: string, patch: ConversationPatch): Promise<Conversation | null> {
    const sets: string[] = [];
    const params: unknown[] = [];
    const push = (column: string, value: unknown): void => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    if (patch.state !== undefined) push("state", patch.state);
    if (patch.lastMessageAt !== undefined) push("last_message_at", patch.lastMessageAt);
    if (patch.unreadCount !== undefined) push("unread_count", patch.unreadCount);
    if (patch.displayName !== undefined) push("display_name", patch.displayName);
    if (patch.botMuted !== undefined) push("bot_muted", patch.botMuted);
    if (sets.length === 0) return this.findById(id);
    params.push(id);
    const { rows } = await this.exec.query(
      `UPDATE conversations SET ${sets.join(", ")} WHERE id = $${params.length}
       RETURNING id, wa_id, display_name, state, bot_muted, last_message_at, unread_count`,
      params,
    );
    return rows.length > 0 ? mapConversation(rows[0]) : null;
  }
}

class PgMessages implements MessageRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async createIfAbsent(
    message: WhatsAppMessage,
  ): Promise<{ message: WhatsAppMessage; created: boolean }> {
    const { rows } = await this.exec.query(
      // Bare ON CONFLICT DO NOTHING: the primary key is the only unique
      // constraint on messages, and this form behaves identically on real
      // Postgres and on the pg-mem emulator used in tests (the targeted
      // form returns a phantom row there).
      `INSERT INTO messages (id, conversation_id, direction, kind, body, media_id, mime_type, filename, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT DO NOTHING
       RETURNING id, conversation_id, direction, kind, body, media_id, mime_type, filename, status, created_at`,
      [
        message.id,
        message.conversationId,
        message.direction,
        message.kind,
        message.body,
        message.mediaId ?? null,
        message.mimeType ?? null,
        message.filename ?? null,
        message.status,
        message.timestamp,
      ],
    );
    if (rows.length > 0) return { message: mapMessage(rows[0]), created: true };
    const existing = await this.findById(message.id);
    if (!existing) throw new Error("message insert failed");
    return { message: existing, created: false };
  }

  async findById(id: string): Promise<WhatsAppMessage | null> {
    const { rows } = await this.exec.query(
      `SELECT id, conversation_id, direction, kind, body, media_id, mime_type, filename, status, created_at
       FROM messages WHERE id = $1`,
      [id],
    );
    return rows.length > 0 ? mapMessage(rows[0]) : null;
  }

  async listByConversation(conversationId: string, latestLimit?: number, beforeMessageId?: string): Promise<WhatsAppMessage[]> {
    if (beforeMessageId !== undefined) {
      // Join the anchor in the same thread; retain database timestamp precision.
      const { rows } = await this.exec.query(
        `SELECT m.id, m.conversation_id, m.direction, m.kind, m.body, m.media_id, m.mime_type, m.filename, m.status, m.created_at
         FROM messages m JOIN messages anchor ON anchor.id = $3 AND anchor.conversation_id = m.conversation_id
         WHERE m.conversation_id = $1 AND (m.created_at < anchor.created_at OR (m.created_at = anchor.created_at AND m.id < anchor.id))
         ORDER BY m.created_at DESC, m.id DESC LIMIT $2`,
        [conversationId, latestLimit ?? null, beforeMessageId],
      );
      return rows.reverse().map(mapMessage);
    }
    const { rows } = await this.exec.query(
      `SELECT id, conversation_id, direction, kind, body, media_id, mime_type, filename, status, created_at
       FROM messages WHERE conversation_id = $1
       ORDER BY created_at ${latestLimit === undefined ? "ASC" : "DESC"}, id ${latestLimit === undefined ? "ASC" : "DESC"}
       LIMIT $2`,
      [conversationId, latestLimit ?? null],
    );
    return (latestLimit === undefined ? rows : rows.reverse()).map(mapMessage);
  }

  async updateStatus(id: string, status: MessageStatus): Promise<WhatsAppMessage | null> {
    const { rows } = await this.exec.query(
      `UPDATE messages SET status = $2 WHERE id = $1
       RETURNING id, conversation_id, direction, kind, body, media_id, mime_type, filename, status, created_at`,
      [id, status],
    );
    return rows.length > 0 ? mapMessage(rows[0]) : null;
  }
}

// ---- Phase 3: store repositories -------------------------------------------

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value === "") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function mapProduct(row: Row): CatalogProduct {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ""),
    price: Number(row.price),
    currency: String(row.currency),
    imageUrl: optionalString(row.image_url),
    variants: parseJson<CatalogVariant[]>(row.variants_json, []),
    inStock: Boolean(row.in_stock),
    active: Boolean(row.active),
    category: optionalString(row.category),
    updatedAt: toIso(row.updated_at),
  };
}

const PRODUCT_COLUMNS =
  "id, name, description, price, currency, image_url, variants_json, in_stock, active, category, updated_at";

class PgProducts implements ProductRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async upsert(product: CatalogProduct): Promise<CatalogProduct> {
    const { rows } = await this.exec.query(
      `INSERT INTO products (id, name, description, price, currency, image_url, variants_json, in_stock, active, category, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         price = EXCLUDED.price,
         currency = EXCLUDED.currency,
         image_url = EXCLUDED.image_url,
         variants_json = EXCLUDED.variants_json,
         in_stock = EXCLUDED.in_stock,
         active = EXCLUDED.active,
         category = EXCLUDED.category,
         updated_at = now()
       RETURNING ${PRODUCT_COLUMNS}`,
      [
        product.id,
        product.name,
        product.description,
        product.price,
        product.currency,
        product.imageUrl ?? null,
        JSON.stringify(product.variants),
        product.inStock,
        product.active,
        product.category ?? null,
      ],
    );
    return mapProduct(rows[0]);
  }

  async findById(id: string): Promise<CatalogProduct | null> {
    const { rows } = await this.exec.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1`, [id]);
    return rows.length > 0 ? mapProduct(rows[0]) : null;
  }

  async list(options?: { activeOnly?: boolean }): Promise<CatalogProduct[]> {
    const { rows } = await this.exec.query(
      `SELECT ${PRODUCT_COLUMNS} FROM products ${options?.activeOnly ? "WHERE active = true" : ""} ORDER BY name ASC`,
    );
    return rows.map(mapProduct);
  }

  async clear(): Promise<void> {
    await this.exec.query("DELETE FROM products");
  }
}

function mapCart(row: Row): Cart {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    waId: String(row.wa_id),
    items: parseJson<Cart["items"]>(row.items_json, []),
    currency: String(row.currency ?? ""),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const CART_COLUMNS = "id, conversation_id, wa_id, currency, items_json, created_at, updated_at";

class PgCarts implements CartRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async findByConversation(conversationId: string): Promise<Cart | null> {
    const { rows } = await this.exec.query(
      `SELECT ${CART_COLUMNS} FROM carts WHERE conversation_id = $1`,
      [conversationId],
    );
    return rows.length > 0 ? mapCart(rows[0]) : null;
  }

  async save(cart: Cart): Promise<Cart> {
    const { rows } = await this.exec.query(
      `INSERT INTO carts (id, conversation_id, wa_id, currency, items_json, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (conversation_id) DO UPDATE SET
         wa_id = EXCLUDED.wa_id,
         currency = EXCLUDED.currency,
         items_json = EXCLUDED.items_json,
         updated_at = now()
       RETURNING ${CART_COLUMNS}`,
      [cart.id, cart.conversationId, cart.waId, cart.currency, JSON.stringify(cart.items)],
    );
    return mapCart(rows[0]);
  }
}

function mapSession(row: Row): CheckoutSession {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    waId: String(row.wa_id),
    state: String(row.state) as CheckoutSession["state"],
    listingIds: parseJson<string[]>(row.listing_json, []),
    selectedProductId: optionalString(row.selected_product_id),
    selectedVariantSku: optionalString(row.selected_variant_sku),
    productStep: (optionalString(row.product_step) as CheckoutSession["productStep"]) ?? undefined,
    customerName: optionalString(row.customer_name),
    deliveryAddress: optionalString(row.delivery_address),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const SESSION_COLUMNS =
  "id, conversation_id, wa_id, state, listing_json, selected_product_id, selected_variant_sku, product_step, customer_name, delivery_address, created_at, updated_at";

class PgCheckoutSessions implements CheckoutSessionRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async findByConversation(conversationId: string): Promise<CheckoutSession | null> {
    const { rows } = await this.exec.query(
      `SELECT ${SESSION_COLUMNS} FROM checkout_sessions WHERE conversation_id = $1`,
      [conversationId],
    );
    return rows.length > 0 ? mapSession(rows[0]) : null;
  }

  async save(session: CheckoutSession): Promise<CheckoutSession> {
    const { rows } = await this.exec.query(
      `INSERT INTO checkout_sessions
         (id, conversation_id, wa_id, state, listing_json, selected_product_id, selected_variant_sku, product_step, customer_name, delivery_address, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
       ON CONFLICT (conversation_id) DO UPDATE SET
         wa_id = EXCLUDED.wa_id,
         state = EXCLUDED.state,
         listing_json = EXCLUDED.listing_json,
         selected_product_id = EXCLUDED.selected_product_id,
         selected_variant_sku = EXCLUDED.selected_variant_sku,
         product_step = EXCLUDED.product_step,
         customer_name = EXCLUDED.customer_name,
         delivery_address = EXCLUDED.delivery_address,
         updated_at = now()
       RETURNING ${SESSION_COLUMNS}`,
      [
        session.id,
        session.conversationId,
        session.waId,
        session.state,
        JSON.stringify(session.listingIds),
        session.selectedProductId ?? null,
        session.selectedVariantSku ?? null,
        session.productStep ?? null,
        session.customerName ?? null,
        session.deliveryAddress ?? null,
      ],
    );
    return mapSession(rows[0]);
  }
}

function mapOrder(row: Row): LocalOrder {
  return {
    id: String(row.id),
    waId: String(row.wa_id),
    conversationId: optionalString(row.conversation_id),
    customerName: String(row.customer_name),
    deliveryAddress: optionalString(row.delivery_address),
    items: parseJson<LocalOrderItem[]>(row.items_json, []),
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    currency: String(row.currency ?? ""),
    status: String(row.status) as LocalOrderStatus,
    source: String(row.source) as OrderSource,
    paymentStatus: String(row.payment_status) as OrderPaymentStatus,
    backendRef: optionalString(row.backend_ref),
    backendError: optionalString(row.backend_error),
    history: parseJson<OrderHistoryEntry[]>(row.history_json, []),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const ORDER_COLUMNS =
  "id, wa_id, conversation_id, customer_name, delivery_address, items_json, subtotal, delivery_fee, total, currency, status, source, payment_status, backend_ref, backend_error, history_json, created_at, updated_at";

class PgOrders implements OrderRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async save(order: LocalOrder): Promise<LocalOrder> {
    const { rows } = await this.exec.query(
      `INSERT INTO orders
         (id, wa_id, conversation_id, customer_name, delivery_address, items_json, subtotal, delivery_fee, total, currency, status, source, payment_status, backend_ref, backend_error, history_json, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, now())
       ON CONFLICT (id) DO UPDATE SET
         wa_id = EXCLUDED.wa_id,
         conversation_id = EXCLUDED.conversation_id,
         customer_name = EXCLUDED.customer_name,
         delivery_address = EXCLUDED.delivery_address,
         items_json = EXCLUDED.items_json,
         subtotal = EXCLUDED.subtotal,
         delivery_fee = EXCLUDED.delivery_fee,
         total = EXCLUDED.total,
         currency = EXCLUDED.currency,
         status = EXCLUDED.status,
         source = EXCLUDED.source,
         payment_status = EXCLUDED.payment_status,
         backend_ref = EXCLUDED.backend_ref,
         backend_error = EXCLUDED.backend_error,
         history_json = EXCLUDED.history_json,
         updated_at = now()
       RETURNING ${ORDER_COLUMNS}`,
      [
        order.id,
        order.waId,
        order.conversationId ?? null,
        order.customerName,
        order.deliveryAddress ?? null,
        JSON.stringify(order.items),
        order.subtotal,
        order.deliveryFee,
        order.total,
        order.currency,
        order.status,
        order.source,
        order.paymentStatus,
        order.backendRef ?? null,
        order.backendError ?? null,
        JSON.stringify(order.history),
      ],
    );
    return mapOrder(rows[0]);
  }

  async findById(id: string): Promise<LocalOrder | null> {
    const { rows } = await this.exec.query(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = $1`, [id]);
    return rows.length > 0 ? mapOrder(rows[0]) : null;
  }

  async list(filter?: OrderListFilter): Promise<LocalOrder[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.status) {
      params.push(filter.status);
      clauses.push(`status = $${params.length}`);
    }
    if (filter?.waId) {
      params.push(filter.waId);
      clauses.push(`wa_id = $${params.length}`);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await this.exec.query(
      `SELECT ${ORDER_COLUMNS} FROM orders ${where} ORDER BY created_at DESC`,
      params,
    );
    return rows.map(mapOrder);
  }
}

class PgSyncLog implements SyncLogRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async add(entry: CatalogSyncLog): Promise<CatalogSyncLog> {
    const { rows } = await this.exec.query(
      `INSERT INTO sync_log (id, started_at, finished_at, source, products_seen, products_upserted, errors_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, started_at, finished_at, source, products_seen, products_upserted, errors_json`,
      [
        entry.id,
        entry.startedAt,
        entry.finishedAt,
        entry.source,
        entry.productsSeen,
        entry.productsUpserted,
        JSON.stringify(entry.errors),
      ],
    );
    const row = rows[0];
    return {
      id: String(row.id),
      startedAt: toIso(row.started_at),
      finishedAt: toIso(row.finished_at),
      source: String(row.source),
      productsSeen: Number(row.products_seen),
      productsUpserted: Number(row.products_upserted),
      errors: parseJson<string[]>(row.errors_json, []),
    };
  }

  async list(limit = 20): Promise<CatalogSyncLog[]> {
    const { rows } = await this.exec.query(
      `SELECT id, started_at, finished_at, source, products_seen, products_upserted, errors_json
       FROM sync_log ORDER BY started_at DESC LIMIT $1`,
      [limit],
    );
    return rows.map((row) => ({
      id: String(row.id),
      startedAt: toIso(row.started_at),
      finishedAt: toIso(row.finished_at),
      source: String(row.source),
      productsSeen: Number(row.products_seen),
      productsUpserted: Number(row.products_upserted),
      errors: parseJson<string[]>(row.errors_json, []),
    }));
  }
}

// ---- Phase 4: AI repositories ----------------------------------------------

function optionalNumber(value: unknown): number | undefined {
  return value === null || value === undefined ? undefined : Number(value);
}

function mapKnowledge(row: Row): KnowledgeEntry {
  return {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content ?? ""),
    tags: parseJson<string[]>(row.tags_json, []),
    active: Boolean(row.active),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const KNOWLEDGE_COLUMNS = "id, title, content, tags_json, active, created_at, updated_at";

class PgKnowledge implements KnowledgeRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async save(entry: KnowledgeEntry): Promise<KnowledgeEntry> {
    const { rows } = await this.exec.query(
      `INSERT INTO knowledge_entries (id, title, content, tags_json, active, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title,
         content = EXCLUDED.content,
         tags_json = EXCLUDED.tags_json,
         active = EXCLUDED.active,
         updated_at = now()
       RETURNING ${KNOWLEDGE_COLUMNS}`,
      [entry.id, entry.title, entry.content, JSON.stringify(entry.tags), entry.active],
    );
    return mapKnowledge(rows[0]);
  }

  async findById(id: string): Promise<KnowledgeEntry | null> {
    const { rows } = await this.exec.query(
      `SELECT ${KNOWLEDGE_COLUMNS} FROM knowledge_entries WHERE id = $1`,
      [id],
    );
    return rows.length > 0 ? mapKnowledge(rows[0]) : null;
  }

  async list(options?: { activeOnly?: boolean }): Promise<KnowledgeEntry[]> {
    const { rows } = await this.exec.query(
      `SELECT ${KNOWLEDGE_COLUMNS} FROM knowledge_entries ${options?.activeOnly ? "WHERE active = true" : ""} ORDER BY title ASC`,
    );
    return rows.map(mapKnowledge);
  }

  async delete(id: string): Promise<boolean> {
    const { rows } = await this.exec.query(
      "DELETE FROM knowledge_entries WHERE id = $1 RETURNING id",
      [id],
    );
    return rows.length > 0;
  }
}

function mapDraft(row: Row): AiDraft {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    waId: String(row.wa_id),
    inReplyToMessageId: optionalString(row.in_reply_to_message_id),
    kind: String(row.kind) as AiDraftKind,
    text: String(row.text ?? ""),
    transcript: optionalString(row.transcript),
    groundingFlags: parseJson<string[]>(row.grounding_flags_json, []),
    status: String(row.status) as AiDraftStatus,
    edited: Boolean(row.edited),
    sentMessageId: optionalString(row.sent_message_id),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const DRAFT_COLUMNS =
  "id, conversation_id, wa_id, in_reply_to_message_id, kind, text, transcript, grounding_flags_json, status, edited, sent_message_id, created_at, updated_at";

class PgDrafts implements AiDraftRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async save(draft: AiDraft): Promise<AiDraft> {
    const { rows } = await this.exec.query(
      `INSERT INTO ai_drafts
         (id, conversation_id, wa_id, in_reply_to_message_id, kind, text, transcript, grounding_flags_json, status, edited, sent_message_id, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now())
       ON CONFLICT (id) DO UPDATE SET
         conversation_id = EXCLUDED.conversation_id,
         wa_id = EXCLUDED.wa_id,
         in_reply_to_message_id = EXCLUDED.in_reply_to_message_id,
         kind = EXCLUDED.kind,
         text = EXCLUDED.text,
         transcript = EXCLUDED.transcript,
         grounding_flags_json = EXCLUDED.grounding_flags_json,
         status = EXCLUDED.status,
         edited = EXCLUDED.edited,
         sent_message_id = EXCLUDED.sent_message_id,
         updated_at = now()
       RETURNING ${DRAFT_COLUMNS}`,
      [
        draft.id,
        draft.conversationId,
        draft.waId,
        draft.inReplyToMessageId ?? null,
        draft.kind,
        draft.text,
        draft.transcript ?? null,
        JSON.stringify(draft.groundingFlags),
        draft.status,
        draft.edited,
        draft.sentMessageId ?? null,
      ],
    );
    return mapDraft(rows[0]);
  }

  async findById(id: string): Promise<AiDraft | null> {
    const { rows } = await this.exec.query(`SELECT ${DRAFT_COLUMNS} FROM ai_drafts WHERE id = $1`, [id]);
    return rows.length > 0 ? mapDraft(rows[0]) : null;
  }

  async list(filter?: AiDraftListFilter): Promise<AiDraft[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.status) {
      params.push(filter.status);
      clauses.push(`status = $${params.length}`);
    }
    if (filter?.conversationId) {
      params.push(filter.conversationId);
      clauses.push(`conversation_id = $${params.length}`);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await this.exec.query(
      `SELECT ${DRAFT_COLUMNS} FROM ai_drafts ${where} ORDER BY created_at DESC`,
      params,
    );
    return rows.map(mapDraft);
  }
}

function mapPayment(row: Row): PaymentVerificationRecord {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    waId: String(row.wa_id),
    messageId: optionalString(row.message_id),
    mediaId: String(row.media_id),
    amountDetected: optionalNumber(row.amount_detected),
    transactionTimeDetected:
      row.transaction_time_detected === null || row.transaction_time_detected === undefined
        ? undefined
        : toIso(row.transaction_time_detected),
    senderHint: optionalString(row.sender_hint),
    receiverHint: optionalString(row.receiver_hint),
    fresh: Boolean(row.fresh),
    expectedAmount: optionalNumber(row.expected_amount),
    matchedOrderId: optionalString(row.matched_order_id),
    createdOrderId: optionalString(row.created_order_id),
    verdict: String(row.verdict) as PaymentVerdict,
    verdictNote: String(row.verdict_note ?? ""),
    status: String(row.status) as PaymentVerificationStatus,
    decisionNote: optionalString(row.decision_note),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    decidedAt:
      row.decided_at === null || row.decided_at === undefined ? undefined : toIso(row.decided_at),
  };
}

const PAYMENT_COLUMNS =
  "id, conversation_id, wa_id, message_id, media_id, amount_detected, transaction_time_detected, sender_hint, receiver_hint, fresh, expected_amount, matched_order_id, created_order_id, verdict, verdict_note, status, decision_note, decided_at, created_at, updated_at";

class PgPaymentVerifications implements PaymentVerificationRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async save(record: PaymentVerificationRecord): Promise<PaymentVerificationRecord> {
    const { rows } = await this.exec.query(
      `INSERT INTO payment_verifications
         (id, conversation_id, wa_id, message_id, media_id, amount_detected, transaction_time_detected, sender_hint, receiver_hint, fresh, expected_amount, matched_order_id, created_order_id, verdict, verdict_note, status, decision_note, decided_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, now())
       ON CONFLICT (id) DO UPDATE SET
         conversation_id = EXCLUDED.conversation_id,
         wa_id = EXCLUDED.wa_id,
         message_id = EXCLUDED.message_id,
         media_id = EXCLUDED.media_id,
         amount_detected = EXCLUDED.amount_detected,
         transaction_time_detected = EXCLUDED.transaction_time_detected,
         sender_hint = EXCLUDED.sender_hint,
         receiver_hint = EXCLUDED.receiver_hint,
         fresh = EXCLUDED.fresh,
         expected_amount = EXCLUDED.expected_amount,
         matched_order_id = EXCLUDED.matched_order_id,
         created_order_id = EXCLUDED.created_order_id,
         verdict = EXCLUDED.verdict,
         verdict_note = EXCLUDED.verdict_note,
         status = EXCLUDED.status,
         decision_note = EXCLUDED.decision_note,
         decided_at = EXCLUDED.decided_at,
         updated_at = now()
       RETURNING ${PAYMENT_COLUMNS}`,
      [
        record.id,
        record.conversationId,
        record.waId,
        record.messageId ?? null,
        record.mediaId,
        record.amountDetected ?? null,
        record.transactionTimeDetected ?? null,
        record.senderHint ?? null,
        record.receiverHint ?? null,
        record.fresh,
        record.expectedAmount ?? null,
        record.matchedOrderId ?? null,
        record.createdOrderId ?? null,
        record.verdict,
        record.verdictNote,
        record.status,
        record.decisionNote ?? null,
        record.decidedAt ?? null,
      ],
    );
    return mapPayment(rows[0]);
  }

  async findById(id: string): Promise<PaymentVerificationRecord | null> {
    const { rows } = await this.exec.query(
      `SELECT ${PAYMENT_COLUMNS} FROM payment_verifications WHERE id = $1`,
      [id],
    );
    return rows.length > 0 ? mapPayment(rows[0]) : null;
  }

  async list(filter?: PaymentVerificationListFilter): Promise<PaymentVerificationRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.status) {
      params.push(filter.status);
      clauses.push(`status = $${params.length}`);
    }
    if (filter?.waId) {
      params.push(filter.waId);
      clauses.push(`wa_id = $${params.length}`);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await this.exec.query(
      `SELECT ${PAYMENT_COLUMNS} FROM payment_verifications ${where} ORDER BY created_at DESC`,
      params,
    );
    return rows.map(mapPayment);
  }
}

class PgAiSettings implements AiSettingsRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async get(key: string): Promise<string | null> {
    const { rows } = await this.exec.query("SELECT value FROM ai_settings WHERE key = $1", [key]);
    return rows.length > 0 ? String(rows[0].value) : null;
  }

  async set(key: string, value: string): Promise<void> {
    await this.exec.query(
      `INSERT INTO ai_settings (key, value, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [key, value],
    );
  }
}

class PgAiAudit implements AiAuditRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async add(entry: AiAuditEntry): Promise<AiAuditEntry> {
    const { rows } = await this.exec.query(
      `INSERT INTO ai_audit_log (id, at, actor, action, entity_type, entity_id, detail)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, at, actor, action, entity_type, entity_id, detail`,
      [entry.id, entry.at, entry.actor, entry.action, entry.entityType, entry.entityId, entry.detail],
    );
    const row = rows[0];
    return {
      id: String(row.id),
      at: toIso(row.at),
      actor: String(row.actor) as AiAuditEntry["actor"],
      action: String(row.action),
      entityType: String(row.entity_type) as AiAuditEntry["entityType"],
      entityId: String(row.entity_id),
      detail: String(row.detail ?? ""),
    };
  }

  async list(filter?: {
    entityType?: string;
    entityId?: string;
    limit?: number;
  }): Promise<AiAuditEntry[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.entityType) {
      params.push(filter.entityType);
      clauses.push(`entity_type = $${params.length}`);
    }
    if (filter?.entityId) {
      params.push(filter.entityId);
      clauses.push(`entity_id = $${params.length}`);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    params.push(filter?.limit ?? 100);
    const { rows } = await this.exec.query(
      `SELECT id, at, actor, action, entity_type, entity_id, detail
       FROM ai_audit_log ${where} ORDER BY at DESC LIMIT $${params.length}`,
      params,
    );
    return rows.map((row) => ({
      id: String(row.id),
      at: toIso(row.at),
      actor: String(row.actor) as AiAuditEntry["actor"],
      action: String(row.action),
      entityType: String(row.entity_type) as AiAuditEntry["entityType"],
      entityId: String(row.entity_id),
      detail: String(row.detail ?? ""),
    }));
  }
}

function mapAuditLog(row: Row): AuditLogEntry {
  return {
    id: String(row.id),
    at: toIso(row.at),
    actor: String(row.actor) as AuditLogEntry["actor"],
    action: String(row.action),
    entityType: String(row.entity_type ?? ""),
    entityId: String(row.entity_id ?? ""),
    detail: String(row.detail ?? ""),
  };
}

class PgAuditLog implements AuditLogRepository {
  constructor(private readonly exec: SqlExecutor) {}

  async add(entry: AuditLogEntry): Promise<AuditLogEntry> {
    const { rows } = await this.exec.query(
      `INSERT INTO audit_log (id, at, actor, action, entity_type, entity_id, detail)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, at, actor, action, entity_type, entity_id, detail`,
      [entry.id, entry.at, entry.actor, entry.action, entry.entityType, entry.entityId, entry.detail],
    );
    return mapAuditLog(rows[0]);
  }

  async list(filter?: {
    actor?: string;
    actionPrefix?: string;
    limit?: number;
  }): Promise<AuditLogEntry[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.actor) {
      params.push(filter.actor);
      clauses.push(`actor = $${params.length}`);
    }
    if (filter?.actionPrefix) {
      params.push(`${filter.actionPrefix}%`);
      clauses.push(`action LIKE $${params.length}`);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    params.push(filter?.limit ?? 100);
    const { rows } = await this.exec.query(
      `SELECT id, at, actor, action, entity_type, entity_id, detail
       FROM audit_log ${where} ORDER BY at DESC LIMIT $${params.length}`,
      params,
    );
    return rows.map(mapAuditLog);
  }
}

class PgWhatsAppOptOuts implements WhatsAppOptOutRepository {
  readonly persistence = "postgres" as const;
  constructor(private readonly exec: SqlExecutor) {}

  private params(scope: WhatsAppOptOutScope): string[] {
    return [scope.workspaceId, scope.installationId, scope.businessAccountId, scope.destinationPhoneNumberId, scope.senderWaId];
  }

  async revoke(scope: WhatsAppOptOutScope, sourceMessageId: string): Promise<void> {
    await this.exec.query(`INSERT INTO whatsapp_opt_outs
      (workspace_id, installation_id, business_account_id, phone_number_id, sender_wa_id, source_message_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (workspace_id, installation_id, business_account_id, phone_number_id, sender_wa_id) DO NOTHING`,
    [...this.params(scope), sourceMessageId]);
  }

  async get(scope: WhatsAppOptOutScope) {
    const { rows } = await this.exec.query<{ source_message_id: string; revoked_at: Date | string }>(
      `SELECT source_message_id, revoked_at FROM whatsapp_opt_outs
       WHERE workspace_id=$1 AND installation_id=$2 AND business_account_id=$3 AND phone_number_id=$4 AND sender_wa_id=$5`,
      this.params(scope),
    );
    const row = rows[0];
    return row ? { sourceMessageId: row.source_message_id, revokedAt: toIso(row.revoked_at) } : null;
  }
}

export function createPostgresRepositories(exec: SqlExecutor): Repositories {
  return {
    users: new PgUsers(exec),
    contacts: new PgContacts(exec),
    conversations: new PgConversations(exec),
    messages: new PgMessages(exec),
    whatsappOptOuts: new PgWhatsAppOptOuts(exec),
    products: new PgProducts(exec),
    carts: new PgCarts(exec),
    checkoutSessions: new PgCheckoutSessions(exec),
    orders: new PgOrders(exec),
    syncLog: new PgSyncLog(exec),
    knowledge: new PgKnowledge(exec),
    drafts: new PgDrafts(exec),
    paymentVerifications: new PgPaymentVerifications(exec),
    aiSettings: new PgAiSettings(exec),
    aiAudit: new PgAiAudit(exec),
    auditLog: new PgAuditLog(exec),
    async ping(): Promise<boolean> {
      try {
        await exec.query("SELECT 1");
        return true;
      } catch {
        return false;
      }
    },
    async close(): Promise<void> {
      // The pool lifecycle belongs to config/db.ts (closeStores).
    },
  };
}
