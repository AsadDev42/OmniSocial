// This companion installation serves one workspace. Its database has no
// tenant column: the configured installation and workspace bind every read
// and internal write.
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import type { WhatsAppMessage } from "@wat/shared";
import type { ConversationPageBoundary, Repositories } from "../db/repositories";
import { KeyedLock } from "../lib/keyed-lock";
import { createLogger } from "../lib/logger";
import { recordAudit } from "../ops/audit";
import type { InboxService } from "./inbox.service";

const log = createLogger("omni-inbox");

function asyncHandler(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

const workspaceId = /^[1-9][0-9]{0,19}$/;
const installationId = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const conversationId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const serviceKey = /^[A-Za-z0-9._~+/=-]{32,256}$/;
const templateNamePattern = /^[A-Za-z0-9_.-]{1,80}$/;
const languageCodePattern = /^[A-Za-z]{2,3}(?:[_-][A-Za-z0-9]{2,8})?$/;
const idempotencyKeyPattern = /^[A-Za-z0-9._:-]{8,128}$/;
const MAX_REPLY_BODY = 4096;
const PAGE_SIZE = 100;
const CONVERSATION_LIST_SCOPE = "conversation-list";
const HISTORY_ANCHOR_BYTES = 1024;
const historyCursor = /^v1\.([A-Za-z0-9_-]{2,1366})\.([A-Za-z0-9_-]{43})$/;
const MAX_TEMPLATE_PARAMS = 20;
const MAX_TEMPLATE_PARAM_LEN = 1024;
const REPLY_IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
const REPLY_IDEMPOTENCY_MAX = 2000;
const digest = (value: string) => createHash("sha256").update(value).digest();

function safeText(value: string | undefined, limit: number): string | undefined {
  return value?.slice(0, limit).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type ParsedReply =
  | { ok: true; mode: "text"; body: string }
  | {
      ok: true;
      mode: "template";
      templateName: string;
      languageCode: string;
      parameters?: string[];
      body?: string;
    }
  | { ok: false; error: string };

function parseReplyPayload(raw: unknown): ParsedReply {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Invalid reply payload." };
  }
  const explicitMode = raw.mode;
  if (explicitMode !== undefined && explicitMode !== "text" && explicitMode !== "template") {
    return { ok: false, error: "Reply mode must be text or template." };
  }
  if (raw.body !== undefined && typeof raw.body !== "string") {
    return { ok: false, error: "Reply body must be a string." };
  }
  if (raw.text !== undefined && typeof raw.text !== "string") {
    return { ok: false, error: "Reply text must be a string." };
  }
  if (raw.templateName !== undefined && typeof raw.templateName !== "string") {
    return { ok: false, error: "Template name must be a string." };
  }
  if (raw.requestId !== undefined && typeof raw.requestId !== "string") {
    return { ok: false, error: "Idempotency key must be a string." };
  }
  if (raw.idempotencyKey !== undefined && typeof raw.idempotencyKey !== "string") {
    return { ok: false, error: "Idempotency key must be a string." };
  }

  const hasTemplateObject = isPlainObject(raw.template);
  if (raw.template !== undefined && typeof raw.template !== "string" && !hasTemplateObject) {
    return { ok: false, error: "Template must be a template name or object." };
  }

  const hasTemplateSignal =
    raw.template !== undefined ||
    (typeof raw.templateName === "string" && raw.templateName.trim() !== "");
  const mode: "text" | "template" =
    explicitMode === "template" || (explicitMode === undefined && hasTemplateSignal)
      ? "template"
      : "text";

  const rawTextInput =
    typeof raw.body === "string" ? raw.body : typeof raw.text === "string" ? raw.text : "";
  const trimmedText = rawTextInput.trim();
  if (trimmedText.length > MAX_REPLY_BODY) {
    return { ok: false, error: "Reply body must be 4,096 characters or fewer." };
  }
  const cleanedText = safeText(trimmedText, MAX_REPLY_BODY)?.trim() ?? "";

  if (mode === "text") {
    if (!cleanedText) {
      return { ok: false, error: "Reply text is required." };
    }
    return { ok: true, mode: "text", body: cleanedText };
  }

  const templateObj = hasTemplateObject ? (raw.template as Record<string, unknown>) : undefined;
  const rawTemplateName =
    typeof raw.templateName === "string" && raw.templateName.trim() !== ""
      ? raw.templateName
      : typeof raw.template === "string"
        ? raw.template
        : templateObj && typeof templateObj.name === "string"
          ? templateObj.name
          : "";
  const templateName = rawTemplateName.trim();
  if (!templateName) {
    return { ok: false, error: "Template name is required for template replies." };
  }
  if (!templateNamePattern.test(templateName)) {
    return { ok: false, error: "Invalid template name." };
  }

  const rawLanguage = raw.languageCode !== undefined ? raw.languageCode : templateObj?.languageCode;
  let languageCode = "en";
  if (rawLanguage !== undefined && rawLanguage !== "") {
    if (typeof rawLanguage !== "string" || !languageCodePattern.test(rawLanguage.trim())) {
      return { ok: false, error: "Invalid template language code." };
    }
    languageCode = rawLanguage.trim();
  }

  const rawParams = raw.parameters !== undefined ? raw.parameters : templateObj?.parameters;
  let parameters: string[] | undefined;
  if (rawParams !== undefined) {
    if (!Array.isArray(rawParams) || rawParams.length > MAX_TEMPLATE_PARAMS) {
      return { ok: false, error: "Template parameters must be an array of up to 20 strings." };
    }
    parameters = [];
    for (const item of rawParams) {
      if (typeof item !== "string" || item.length > MAX_TEMPLATE_PARAM_LEN) {
        return { ok: false, error: "Template parameters must be strings of 1,024 characters or fewer." };
      }
      parameters.push(safeText(item, MAX_TEMPLATE_PARAM_LEN) ?? "");
    }
  }

  return {
    ok: true,
    mode: "template",
    templateName,
    languageCode,
    parameters,
    body: cleanedText || undefined,
  };
}

type ParsedTakeover =
  | { ok: true; botMuted: boolean; ownerId?: string; reason?: string }
  | { ok: false; error: string };

function parseTakeoverPayload(raw: unknown): ParsedTakeover {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Invalid takeover payload." };
  }
  if (typeof raw.botMuted !== "boolean") {
    return { ok: false, error: "botMuted must be a boolean." };
  }
  const actorRaw = raw.ownerId !== undefined ? raw.ownerId : raw.updatedBy;
  let ownerId: string | undefined;
  if (actorRaw !== undefined && actorRaw !== null && actorRaw !== "") {
    if (typeof actorRaw === "string") {
      const trimmed = actorRaw.trim();
      if (trimmed.length > 128) {
        return { ok: false, error: "ownerId must be 128 characters or fewer." };
      }
      ownerId = safeText(trimmed, 128);
    } else if (typeof actorRaw === "number" && Number.isSafeInteger(actorRaw) && actorRaw >= 0) {
      ownerId = String(actorRaw);
    } else {
      return { ok: false, error: "ownerId must be a string or non-negative integer." };
    }
  }
  let reason: string | undefined;
  if (raw.reason !== undefined && raw.reason !== null && raw.reason !== "") {
    if (typeof raw.reason !== "string") {
      return { ok: false, error: "reason must be a string." };
    }
    const trimmed = raw.reason.trim();
    if (trimmed.length > 500) {
      return { ok: false, error: "reason must be 500 characters or fewer." };
    }
    reason = safeText(trimmed, 500);
  }
  return { ok: true, botMuted: raw.botMuted, ownerId, reason };
}

function extractReplyIdempotencyKey(req: Request): { ok: true; key: string | null } | { ok: false; error: string } {
  const headerKey = (req.get("Idempotency-Key") ?? "").trim();
  const raw = isPlainObject(req.body) ? req.body : undefined;
  const rawRequestId = typeof raw?.requestId === "string" ? raw.requestId.trim() : "";
  const rawIdemKey = typeof raw?.idempotencyKey === "string" ? raw.idempotencyKey.trim() : "";
  if (rawRequestId && rawIdemKey && rawRequestId !== rawIdemKey) {
    return { ok: false, error: "Conflicting idempotency keys." };
  }
  const bodyKey = rawIdemKey || rawRequestId;
  if (headerKey && bodyKey && headerKey !== bodyKey) {
    return { ok: false, error: "Conflicting idempotency keys." };
  }
  const key = headerKey || bodyKey;
  if (!key) return { ok: true, key: null };
  if (!idempotencyKeyPattern.test(key)) {
    return { ok: false, error: "Invalid idempotency key." };
  }
  return { ok: true, key };
}

function replyPayloadFingerprint(parsed: Exclude<ParsedReply, { ok: false }>): string {
  const canonical = parsed.mode === "template"
    ? {
        mode: "template",
        templateName: parsed.templateName,
        languageCode: parsed.languageCode,
        parameters: parsed.parameters ?? [],
        body: parsed.body ?? "",
      }
    : { mode: "text", body: parsed.body };
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export function omniInboxRouter(
  repos: Repositories,
  env: NodeJS.ProcessEnv = process.env,
  inbox?: InboxService,
) {
  const router = Router();
  const workspace = env.OMNI_WHATSAPP_WORKSPACE_ID ?? "";
  const installation = env.OMNI_WHATSAPP_INSTALLATION_ID ?? "";
  const key = env.OMNI_WHATSAPP_SERVICE_KEY ?? "";
  const enabled = workspaceId.test(workspace) && installationId.test(installation) && serviceKey.test(key);
  const expected = digest(`Bearer ${key}`);
  const signHistory = (id: string, encodedAnchor: string) => createHmac("sha256", key)
    .update(JSON.stringify(["omni-whatsapp-history-v1", workspace, installation, id, encodedAnchor]))
    .digest("base64url");
  function encodeHistory(id: string, anchor: string) {
    const bytes = Buffer.from(anchor);
    if (bytes.length < 1 || bytes.length > HISTORY_ANCHOR_BYTES) throw new Error("Invalid WhatsApp history anchor.");
    const encoded = bytes.toString("base64url");
    return `v1.${encoded}.${signHistory(id, encoded)}`;
  }
  function decodeHistory(id: string, input: unknown): string | null {
    const match = typeof input === "string" && input.length <= 1413 ? historyCursor.exec(input) : null;
    if (!match) return null;
    const [, encoded, signature] = match;
    if (!timingSafeEqual(Buffer.from(signHistory(id, encoded)), Buffer.from(signature))) return null;
    const bytes = Buffer.from(encoded, "base64url");
    const value = bytes.toString("utf8");
    return bytes.length && bytes.length <= HISTORY_ANCHOR_BYTES && Buffer.from(value).toString("base64url") === encoded
      ? value : null;
  }
  const replyLock = new KeyedLock();
  const replyReceipts = new Map<string, { fingerprint: string; createdAt: number; payload: Record<string, unknown> }>();

  function pruneReplyReceipts(now: number): void {
    for (const [entryKey, entry] of replyReceipts) {
      if (now - entry.createdAt > REPLY_IDEMPOTENCY_TTL_MS) {
        replyReceipts.delete(entryKey);
      }
    }
    while (replyReceipts.size > REPLY_IDEMPOTENCY_MAX) {
      const oldest = replyReceipts.keys().next().value;
      if (oldest === undefined) break;
      replyReceipts.delete(oldest);
    }
  }

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!enabled) {
      res.status(404).json({ error: "Not found." });
      return;
    }
    const auth = req.get("Authorization") ?? "";
    if (auth.length > 263 || !timingSafeEqual(digest(auth), expected)) {
      res.status(401).json({ error: "Unauthorized." });
      return;
    }
    if (req.get("X-Omni-Workspace-Id") !== workspace ||
        req.get("X-Omni-Installation-Id") !== installation) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    next();
  });

  router.get("/conversations", asyncHandler(async (req, res) => {
    let before: ConversationPageBoundary | undefined;
    if (req.query.before !== undefined) {
      const decoded = decodeHistory(CONVERSATION_LIST_SCOPE, req.query.before);
      let parsed: unknown;
      try { parsed = decoded ? JSON.parse(decoded) : null; } catch { parsed = null; }
      if (!isPlainObject(parsed) || typeof parsed.id !== "string" || !conversationId.test(parsed.id) ||
          typeof parsed.at !== "string" || parsed.at.length > 80 || !Number.isFinite(Date.parse(parsed.at))) {
        res.status(400).json({ error: "Invalid conversation list cursor." });
        return;
      }
      before = { id: parsed.id, at: parsed.at };
    }
    const rows = await repos.conversations.listPage(PAGE_SIZE + 1, before);
    const page = rows.slice(0, PAGE_SIZE);
    const last = page[page.length - 1];
    res.json({
      conversations: page.map(({ conversation: { id, displayName, state, botMuted, lastMessageAt, unreadCount } }) => ({
        id, displayName: safeText(displayName, 160), state, botMuted, lastMessageAt, unreadCount,
      })),
      nextCursor: rows.length > PAGE_SIZE ?
        encodeHistory(CONVERSATION_LIST_SCOPE, JSON.stringify({ id: last.conversation.id, at: last.at })) : null,
    });
  }));
  router.all("/conversations", (_req, res) => {
    res.set("Allow", "GET").status(405).json({ error: "Method not allowed." });
  });

  router.get("/conversations/:id/messages", asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!conversationId.test(id)) {
      res.status(400).json({ error: "Invalid conversation." });
      return;
    }
    const older = req.query.before !== undefined;
    const beforeId = older ? decodeHistory(id, req.query.before) : undefined;
    if (beforeId === null) {
      res.status(400).json({ error: "Invalid message history cursor." });
      return;
    }
    if (!await repos.conversations.findById(id)) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const rows = await repos.messages.listByConversation(id, PAGE_SIZE + 1, beforeId);
    const more = rows.length > PAGE_SIZE;
    const page = more ? rows.slice(1) : rows;
    res.json({ messages: page.map(({ id, conversationId, direction, kind, body, status, timestamp }) => ({
      id, conversationId, direction, kind, body: safeText(body, MAX_REPLY_BODY),
      status: direction === "outbound" && /^(stub-msg-|dryrun-)/.test(id) ? "dry_run" : status, timestamp,
    })), nextCursor: more ? encodeHistory(id, page[0].id) : null });
  }));
  router.all("/conversations/:id/messages", (_req, res) => {
    res.set("Allow", "GET").status(405).json({ error: "Method not allowed." });
  });

  router.post("/conversations/:id/reply", asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!conversationId.test(id)) {
      res.status(400).json({ error: "Invalid conversation." });
      return;
    }
    const parsed = parseReplyPayload(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const idem = extractReplyIdempotencyKey(req);
    if (!idem.ok) {
      res.status(400).json({ error: idem.error });
      return;
    }

    const executeSend = async (): Promise<
      | { status: 201; body: Record<string, unknown> }
      | { status: 404 | 502; body: { error: string } }
    > => {
      const existing = await repos.conversations.findById(id);
      if (!existing) {
        return { status: 404, body: { error: "Conversation not found." } };
      }

      const engine = inbox ? inbox.engineName : "stub";
      const dryRun = engine !== "cloud-api";
      let stored: WhatsAppMessage | null;
      try {
        if (inbox) {
          stored = parsed.mode === "template"
            ? await inbox.sendTemplateMessage(id, {
                templateName: parsed.templateName,
                languageCode: parsed.languageCode,
                parameters: parsed.parameters,
                body: parsed.body,
                preserveBotMuted: true,
              })
            : await inbox.sendMessage(id, parsed.body, { preserveBotMuted: true });
        } else {
          const timestamp = new Date().toISOString();
          const storedBody = parsed.mode === "template"
            ? (parsed.body ?? `[template:${parsed.templateName}]`)
            : parsed.body;
          const message: WhatsAppMessage = {
            id: `dryrun-${randomUUID()}`,
            conversationId: id,
            direction: "outbound",
            kind: "text",
            body: storedBody,
            status: "sent",
            timestamp,
          };
          const created = await repos.messages.createIfAbsent(message);
          stored = created.message;
          await repos.conversations.update(id, {
            lastMessageAt: timestamp,
            state: existing.botMuted ? "handed_to_owner" : "awaiting_customer",
          });
        }
      } catch (err) {
        log.warn("omni-inbox reply failed", { conversationId: id, mode: parsed.mode, engine, error: err });
        return { status: 502, body: { error: "WhatsApp reply could not be delivered." } };
      }

      if (!stored) {
        return { status: 404, body: { error: "Conversation not found." } };
      }

      recordAudit(repos, {
        actor: "system",
        action: parsed.mode === "template" ? "omni_inbox.reply_template" : "omni_inbox.reply_text",
        entityType: "conversation",
        entityId: id,
        detail: `mode=${parsed.mode} engine=${engine} messageId=${stored.id}${parsed.mode === "template" ? ` template=${parsed.templateName}` : ""}`,
      });

      return {
        status: 201,
        body: {
          ok: true,
          id: stored.id,
          conversationId: stored.conversationId,
          direction: stored.direction,
          kind: stored.kind,
          mode: parsed.mode,
          ...(parsed.mode === "template" ? { templateName: parsed.templateName } : {}),
          body: safeText(stored.body, MAX_REPLY_BODY) ?? "",
          status: dryRun ? "dry_run" : stored.status === "sent" ? "accepted" : stored.status,
          timestamp: stored.timestamp,
          dryRun,
          engine,
        },
      };
    };

    if (!idem.key) {
      const outcome = await executeSend();
      res.status(outcome.status).json(outcome.body);
      return;
    }

    const cacheKey = `${id}::${idem.key}`;
    const fingerprint = replyPayloadFingerprint(parsed);
    await replyLock.run(cacheKey, async () => {
      const now = Date.now();
      pruneReplyReceipts(now);
      const cached = replyReceipts.get(cacheKey);
      if (cached) {
        if (cached.fingerprint !== fingerprint) {
          res.status(409).json({ error: "Idempotency key was already used for a different reply." });
          return;
        }
        res.status(200).json({ ...cached.payload, idempotentReplay: true });
        return;
      }
      const outcome = await executeSend();
      if (outcome.status === 201) {
        replyReceipts.set(cacheKey, { fingerprint, createdAt: Date.now(), payload: outcome.body });
        pruneReplyReceipts(Date.now());
      }
      res.status(outcome.status).json(outcome.body);
    });
  }));
  router.all("/conversations/:id/reply", (_req, res) => {
    res.set("Allow", "POST").status(405).json({ error: "Method not allowed." });
  });

  router.post("/conversations/:id/takeover", asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!conversationId.test(id)) {
      res.status(400).json({ error: "Invalid conversation." });
      return;
    }
    const parsed = parseTakeoverPayload(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const updated = inbox
      ? await inbox.setBotMuted(id, parsed.botMuted)
      : await repos.conversations.update(id, {
          botMuted: parsed.botMuted,
          ...(parsed.botMuted ? { state: "handed_to_owner" as const } : {}),
        });
    if (!updated) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }

    const detailParts = [`botMuted=${updated.botMuted}`];
    if (parsed.ownerId) detailParts.push(`ownerId=${parsed.ownerId}`);
    if (parsed.reason) detailParts.push(`reason=${parsed.reason}`);
    recordAudit(repos, {
      actor: "system",
      action: updated.botMuted ? "omni_inbox.takeover_enabled" : "omni_inbox.takeover_resumed",
      entityType: "conversation",
      entityId: id,
      detail: detailParts.join(" "),
    });

    res.status(200).json({
      ok: true,
      conversationId: updated.id,
      botMuted: updated.botMuted,
    });
  }));
  router.all("/conversations/:id/takeover", (_req, res) => {
    res.set("Allow", "POST").status(405).json({ error: "Method not allowed." });
  });

  router.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "POST") {
      res.set("Allow", "GET, POST").status(405).json({ error: "Method not allowed." });
      return;
    }
    next();
  });

  return router;
}
