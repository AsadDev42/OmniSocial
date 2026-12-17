// Operations routes (Phase 5).
// GET /ready is public (load balancers and uptime checks need it) and never
// leaks values: it reports WHICH engine/provider is configured by name and
// whether the database answers, never tokens or URLs. /audit and /metrics
// are owner-only.

import { Router, type NextFunction, type Request, type Response } from "express";
import type { MetricsResponse, ReadinessResponse } from "@wat/shared";
import type { AppConfig } from "../config/env";
import { whatsappConfigured } from "../config/env";
import { STORE_FIXTURE_WARNING } from "../config/validate";
import type { Repositories } from "../db/repositories";
import type { AuthService } from "../auth/auth.service";
import { requireAuth } from "../auth/auth.middleware";

const API_VERSION = "1.0.0";

function asyncRoute(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

export interface OpsDeps {
  config: AppConfig;
  repos: Repositories;
  auth: AuthService;
  /** Boot-time warnings computed once at startup. */
  configWarnings: string[];
  /** Kind of the store backend in use right now ("fixture", "shopify", ...). */
  storeKind?: () => string;
  startedAt: number;
}

export function createOpsRouter(deps: OpsDeps): Router {
  const router = Router();
  const { config, repos } = deps;
  // The number and the store can be connected from Settings after boot, so
  // "live" is read per request and boot-time warnings that no longer hold are dropped.
  const isLive = (): boolean => whatsappConfigured(config);

  router.get(
    "/ready",
    asyncRoute(async (_req, res) => {
      const dbOk = await repos.ping().catch(() => false);
      const live = isLive();
      const storeKind = deps.storeKind?.() ?? (config.store.apiBaseUrl ? "http" : "fixture");
      const configWarnings = deps.configWarnings.filter(
        (w) => !(w === STORE_FIXTURE_WARNING && storeKind !== "fixture") && !(w.startsWith("WhatsApp") && live),
      );
      const body: ReadinessResponse = {
        status: dbOk ? "ready" : "not_ready",
        service: "whatsapp-automation-tool-api",
        version: API_VERSION,
        time: new Date().toISOString(),
        mode: live ? "live" : "stub",
        checks: {
          database: config.databaseUrl ? (dbOk ? "ok" : "error") : "memory",
          whatsappEngine: live ? "cloud-api" : "stub",
          aiMode: config.ai.mode,
          storeBackend: storeKind,
        },
        configWarnings,
      };
      res.status(dbOk ? 200 : 503).json(body);
    }),
  );

  router.get(
    "/audit",
    requireAuth(deps.auth),
    asyncRoute(async (req, res) => {
      const limitRaw = Number(req.query.limit ?? 100);
      const limit = Number.isFinite(limitRaw) ? Math.min(500, Math.max(1, Math.trunc(limitRaw))) : 100;
      const entries = await repos.auditLog.list({
        actor: typeof req.query.actor === "string" ? req.query.actor : undefined,
        actionPrefix: typeof req.query.action === "string" ? req.query.action : undefined,
        limit,
      });
      res.json({ entries });
    }),
  );

  router.get(
    "/metrics",
    requireAuth(deps.auth),
    asyncRoute(async (_req, res) => {
      const [conversations, orders, pendingDrafts, awaiting] = await Promise.all([
        repos.conversations.list(),
        repos.orders.list(),
        repos.drafts.list({ status: "pending" }),
        repos.paymentVerifications.list({ status: "awaiting_owner" }),
      ]);
      // Messages are counted per conversation: the repository deliberately
      // exposes no global message scan, and at this tool's scale the
      // per-conversation reads are cheap and exact.
      const byMessageStatus: MetricsResponse["messages"]["byStatus"] = {};
      let messageTotal = 0;
      for (const conversation of conversations) {
        const thread = await repos.messages.listByConversation(conversation.id);
        messageTotal += thread.length;
        for (const message of thread) {
          byMessageStatus[message.status] = (byMessageStatus[message.status] ?? 0) + 1;
        }
      }
      const byOrderStatus: MetricsResponse["orders"]["byStatus"] = {};
      let unpaid = 0;
      for (const order of orders) {
        byOrderStatus[order.status] = (byOrderStatus[order.status] ?? 0) + 1;
        if (order.paymentStatus !== "paid") unpaid += 1;
      }
      const body: MetricsResponse = {
        time: new Date().toISOString(),
        uptimeSeconds: Math.floor((Date.now() - deps.startedAt) / 1000),
        mode: isLive() ? "live" : "stub",
        conversations: {
          total: conversations.length,
          handedToOwner: conversations.filter((c) => c.state === "handed_to_owner").length,
          botMuted: conversations.filter((c) => c.botMuted).length,
        },
        messages: { total: messageTotal, byStatus: byMessageStatus },
        orders: { total: orders.length, byStatus: byOrderStatus, unpaid },
        ai: { pendingDrafts: pendingDrafts.length, awaitingPayments: awaiting.length },
      };
      res.json(body);
    }),
  );

  return router;
}
