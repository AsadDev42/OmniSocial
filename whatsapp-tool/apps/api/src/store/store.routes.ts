// Owner-facing store routes (dashboard + integrations), all behind auth.
//   GET  /store/products            local synced catalogue
//   GET  /store/products/:id        one catalogue product
//   POST /store/sync                pull the catalogue from the store backend
//   GET  /store/sync-log            recent sync runs
//   GET  /store/connection          which store the catalogue comes from
//   POST /store/connection/preview  probe a store address (detect platform, sample products)
//   PUT  /store/connection          connect a store and import its catalogue
//   DELETE /store/connection        disconnect (back to the env / TEST store)
//   GET  /store/orders              local orders (optional ?status= / ?waId=)
//   POST /store/orders              create an order (Phase 4 verification
//                                   calls this once a payment is confirmed)
//   GET  /store/orders/:id          one order
//   POST /store/orders/:id/confirm      confirm: create it in the store, tell the customer
//   POST /store/orders/:id/reject       reject (never reaches the store), tell the customer
//   POST /store/orders/:id/message      { kind: reconfirm | followup, text? } message the customer
//   GET  /store/orders/:id/templates    the default customer messages, to edit before sending
//   POST /store/orders/sync-status      pull status changes made in the store's admin panel
//   POST /store/orders/:id/transition   fulfilment steps (orders the store does not manage)
//   POST /store/orders/:id/mark-paid    record payment received (and pass it to the store)
//   POST /store/orders/:id/sync-backend retry what the store is still missing
//   GET  /store/orders/:id/invoice      PDF invoice download
// Prices are never accepted from callers: order creation takes product ids
// and quantities, and the orders service prices everything from the synced
// catalogue.

import { Router, type NextFunction, type Request, type Response } from "express";
import type { LocalOrderStatus } from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { AuthService } from "../auth/auth.service";
import { requireAuth } from "../auth/auth.middleware";
import type { CatalogService } from "./catalog.service";
import type { OrdersService } from "./orders.service";
import { OrderError } from "./orders.service";
import type { OrderActionsService } from "./order-actions";
import type { OrderStatusSyncService } from "./order-status-sync";
import type { ConnectInput, StoreConnectionService } from "./store.connection";
import { buildInvoicePdf } from "./invoice";
import type { Repositories } from "../db/repositories";
import { recordAudit } from "../ops/audit";

export interface StoreServices {
  catalog: CatalogService;
  orders: OrdersService;
  connection: StoreConnectionService;
  actions: OrderActionsService;
  statusSync: OrderStatusSyncService;
}

function forwardErrors(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

/** Coerces an untrusted JSON body into a ConnectInput (strings only). */
function connectInput(body: unknown): ConnectInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);
  return {
    url: text(b.url) ?? "",
    apiKey: text(b.apiKey),
    platform: text(b.platform) || undefined,
    currency: text(b.currency) || undefined,
  };
}

const ORDER_STATUSES: ReadonlySet<string> = new Set([
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
]);

export function storeRouter(
  auth: AuthService,
  services: StoreServices,
  config: AppConfig,
  repos?: Repositories,
): Router {
  const router = Router();
  router.use(requireAuth(auth));

  router.get(
    "/products",
    forwardErrors(async (req, res) => {
      const products = await services.catalog.list(
        req.query.active === "1" ? { activeOnly: true } : undefined,
      );
      res.json({ products });
    }),
  );

  router.get(
    "/products/:id",
    forwardErrors(async (req, res) => {
      const product = await services.catalog.get(req.params.id);
      if (!product) {
        res.status(404).json({ error: { code: "not_found", message: "Product not found" } });
        return;
      }
      res.json({ product });
    }),
  );

  router.post(
    "/sync",
    forwardErrors(async (_req, res) => {
      const sync = await services.catalog.sync();
      if (repos) {
        recordAudit(repos, {
          actor: "owner",
          action: "catalogue.sync",
          entityType: "sync",
          entityId: sync.id,
          detail: `Catalogue sync from ${sync.source}: ${sync.productsUpserted} products upserted, ${sync.errors.length} error(s)`,
        });
      }
      res.json({ sync });
    }),
  );

  router.get("/connection", (_req, res) => {
    res.json({ connection: services.connection.info() });
  });

  // Express 4 does not forward rejected promises, so these hand typed
  // service errors (HttpError) to the central error middleware explicitly.
  router.post(
    "/connection/preview",
    forwardErrors(async (req, res) => {
      const preview = await services.connection.preview(connectInput(req.body));
      res.json({ preview });
    }),
  );

  router.put(
    "/connection",
    forwardErrors(async (req, res) => {
      res.json(await services.connection.connect(connectInput(req.body)));
    }),
  );

  router.delete(
    "/connection",
    forwardErrors(async (_req, res) => {
      res.json(await services.connection.disconnect());
    }),
  );

  router.get(
    "/sync-log",
    forwardErrors(async (_req, res) => {
      const entries = await services.catalog.recentSyncs(20);
      res.json({ entries });
    }),
  );

  router.get(
    "/orders",
    forwardErrors(async (req, res) => {
      // Pick up status changes made in the store's admin panel (at most once every 45 seconds).
      await services.statusSync.runIfStale(45_000);
      const status = String(req.query.status ?? "");
      const waId = String(req.query.waId ?? "");
      const orders = await services.orders.listOrders({
        ...(ORDER_STATUSES.has(status) ? { status: status as LocalOrderStatus } : {}),
        ...(waId ? { waId } : {}),
      });
      res.json({ orders });
    }),
  );

  router.post(
    "/orders",
    forwardErrors(async (req, res) => {
      try {
        const body = (req.body ?? {}) as {
          waId?: unknown;
          conversationId?: unknown;
          customerName?: unknown;
          deliveryAddress?: unknown;
          items?: unknown;
          source?: unknown;
        };
        if (typeof body.waId !== "string" || !Array.isArray(body.items)) {
          res.status(400).json({
            error: { code: "bad_request", message: "waId and an items array are required" },
          });
          return;
        }
        const source = body.source === "manual" || body.source === "whatsapp-flow" ? body.source : "api";
        const order = await services.orders.createOrder({
          waId: body.waId,
          conversationId: typeof body.conversationId === "string" ? body.conversationId : undefined,
          customerName: typeof body.customerName === "string" ? body.customerName : "",
          deliveryAddress: typeof body.deliveryAddress === "string" ? body.deliveryAddress : undefined,
          items: body.items.map((raw) => {
            const item = (raw ?? {}) as { productId?: unknown; variantSku?: unknown; quantity?: unknown };
            return {
              productId: String(item.productId ?? ""),
              variantSku: typeof item.variantSku === "string" ? item.variantSku : undefined,
              quantity: Number(item.quantity ?? 0),
            };
          }),
          source,
        });
        res.status(201).json({ order });
      } catch (err) {
        sendOrderError(res, err);
      }
    }),
  );

  // ---- owner actions on an order, each with a message to the customer ---------

  // Pulls status changes made in the store's admin panel (also runs by itself every minute).
  router.post(
    "/orders/sync-status",
    forwardErrors(async (_req, res) => {
      res.json(await services.statusSync.run());
    }),
  );

  router.get(
    "/orders/:id/templates",
    forwardErrors(async (req, res) => {
      const order = await services.orders.getOrder(req.params.id);
      if (!order) throw new OrderError("not_found", 404, "Order not found");
      res.json({ templates: services.actions.templates(order) });
    }),
  );

  router.post(
    "/orders/:id/confirm",
    forwardErrors(async (req, res) => {
      const result = await services.actions.confirm(req.params.id);
      if (repos) {
        recordAudit(repos, {
          actor: "owner",
          action: "order.confirm",
          entityType: "order",
          entityId: result.order.id,
          detail: `Order confirmed${result.order.backendRef ? ` and created in the store as ${result.order.backendRef}` : ""}`,
        });
      }
      res.json(result);
    }),
  );

  router.post(
    "/orders/:id/reject",
    forwardErrors(async (req, res) => {
      const reason = (req.body as { reason?: unknown } | undefined)?.reason;
      const result = await services.actions.reject(req.params.id, typeof reason === "string" ? reason : undefined);
      if (repos) {
        recordAudit(repos, {
          actor: "owner",
          action: "order.reject",
          entityType: "order",
          entityId: result.order.id,
          detail: "Order rejected; it was never sent to the store",
        });
      }
      res.json(result);
    }),
  );

  router.post(
    "/orders/:id/message",
    forwardErrors(async (req, res) => {
      const body = (req.body ?? {}) as { kind?: unknown; text?: unknown };
      if (body.kind !== "reconfirm" && body.kind !== "followup") {
        throw new OrderError("bad_request", 400, 'kind must be "reconfirm" or "followup"');
      }
      const result = await services.actions.message(
        req.params.id,
        body.kind,
        typeof body.text === "string" ? body.text.slice(0, 1000) : undefined,
      );
      if (repos) {
        recordAudit(repos, {
          actor: "owner",
          action: `order.${body.kind}`,
          entityType: "order",
          entityId: result.order.id,
          detail: result.message?.sent ? "Message sent to the customer" : `Message not sent: ${result.message?.error ?? "unknown"}`,
        });
      }
      res.json(result);
    }),
  );

  router.get(
    "/orders/:id",
    forwardErrors(async (req, res) => {
      const order = await services.orders.getOrder(req.params.id);
      if (!order) {
        res.status(404).json({ error: { code: "not_found", message: "Order not found" } });
        return;
      }
      res.json({ order });
    }),
  );

  router.post(
    "/orders/:id/transition",
    forwardErrors(async (req, res) => {
      try {
        const to = String((req.body as { to?: unknown })?.to ?? "");
        if (!ORDER_STATUSES.has(to)) {
          res.status(400).json({ error: { code: "bad_request", message: "Unknown target status" } });
          return;
        }
        const note = (req.body as { note?: unknown })?.note;
        const order = await services.orders.transition(
          req.params.id,
          to as LocalOrderStatus,
          typeof note === "string" ? note : undefined,
        );
        if (repos) {
          recordAudit(repos, {
            actor: "owner",
            action: "order.transition",
            entityType: "order",
            entityId: order.id,
            detail: `Order moved to ${order.status}`,
          });
        }
        res.json({ order });
      } catch (err) {
        sendOrderError(res, err);
      }
    }),
  );

  router.post(
    "/orders/:id/mark-paid",
    forwardErrors(async (req, res) => {
      try {
        const note = (req.body as { note?: unknown })?.note;
        const order = await services.orders.markPaid(
          req.params.id,
          typeof note === "string" ? note : undefined,
        );
        if (repos) {
          recordAudit(repos, {
            actor: "owner",
            action: "order.mark_paid",
            entityType: "order",
            entityId: order.id,
            detail: "Order marked paid by the owner",
          });
        }
        res.json({ order });
      } catch (err) {
        sendOrderError(res, err);
      }
    }),
  );

  // Retry whatever the store backend is still missing (the order, its payment).
  router.post(
    "/orders/:id/sync-backend",
    forwardErrors(async (req, res) => {
      try {
        const order = await services.orders.syncBackend(req.params.id);
        if (repos) {
          recordAudit(repos, {
            actor: "owner",
            action: "order.sync_backend",
            entityType: "order",
            entityId: order.id,
            detail: order.backendError ? `Store sync still failing: ${order.backendError}` : "Order synced with the store",
          });
        }
        res.json({ order });
      } catch (err) {
        sendOrderError(res, err);
      }
    }),
  );

  router.get(
    "/orders/:id/invoice",
    forwardErrors(async (req, res) => {
      const order = await services.orders.getOrder(req.params.id);
      if (!order) {
        res.status(404).json({ error: { code: "not_found", message: "Order not found" } });
        return;
      }
      const pdf = await buildInvoicePdf(order, config.store.name);
      res
        .status(200)
        .type("application/pdf")
        .set("Content-Disposition", `attachment; filename="invoice-${order.id}.pdf"`)
        .send(pdf);
    }),
  );

  return router;
}

function sendOrderError(res: import("express").Response, err: unknown): void {
  if (err instanceof OrderError) {
    res.status(err.httpStatus).json({ error: { code: err.code, message: err.message } });
    return;
  }
  throw err;
}
