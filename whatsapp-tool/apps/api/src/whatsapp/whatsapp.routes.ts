// WhatsApp webhook routes.
//   GET  /webhooks/whatsapp  — Meta subscription verification (hub challenge).
//   POST /webhooks/whatsapp  — inbound messages and status updates.
// The POST handler verifies the signature, parses messages and statuses
// through the adapter, and hands them to the inbox pipeline (persist +
// broadcast). Parsing is deduplicated by engine message id, so answering
// 500 on a processing failure is safe: Meta retries and nothing doubles.

import { Router } from "express";
import type { WhatsAppAdapter } from "./whatsapp.adapter";
import type { InboxService } from "../inbox/inbox.service";

export interface WhatsappRouterOptions {
  /**
   * When true, POST /webhooks/whatsapp persists + deduplicates inbound messages
   * synchronously before answering 200 OK, and dispatches slow checkout/AI/media
   * automation hooks asynchronously so Meta never hits its 5s webhook timeout.
   * Defaults to true in production or whenever the live cloud-api adapter is active.
   */
  asyncProcessing?: boolean;
}

export function whatsappRouter(
  adapter: WhatsAppAdapter,
  inbox?: InboxService,
  isProduction = false,
  options?: WhatsappRouterOptions,
): Router {
  const router = Router();

  router.get("/webhooks/whatsapp", (req, res) => {
    const mode = String(req.query["hub.mode"] ?? "");
    const token = String(req.query["hub.verify_token"] ?? "");
    const challenge = String(req.query["hub.challenge"] ?? "");
    const accepted = adapter.verifyWebhook(mode, token, challenge);
    if (accepted !== null) {
      res.status(200).type("text/plain").send(accepted);
      return;
    }
    res.status(403).json({ error: { code: "forbidden", message: "Webhook verification failed" } });
  });

  router.post("/webhooks/whatsapp", async (req, res) => {
    if (isProduction && adapter.name === "stub") {
      res.status(401).json({ error: { code: "bad_signature", message: "WhatsApp Cloud API is not configured" } });
      return;
    }
    const raw = (req as unknown as { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    if (!adapter.verifySignature(raw, req.header("x-hub-signature-256"))) {
      res.status(401).json({ error: { code: "bad_signature", message: "Invalid webhook signature" } });
      return;
    }
    try {
      const messages = adapter.parseInbound(req.body);
      const statuses = adapter.parseStatuses(req.body);
      const deferHook = options?.asyncProcessing ?? (isProduction || adapter.name === "cloud-api");
      if (inbox) {
        for (const event of messages) await inbox.handleInbound(event, { deferHook });
        for (const event of statuses) await inbox.handleStatus(event);
      } else {
        console.log(
          `[whatsapp:${adapter.name}] webhook received, ${messages.length} message(s), ${statuses.length} status update(s) (no inbox wired)`,
        );
      }
      res.status(200).json({ received: true, ...(deferHook && messages.length > 0 ? { async: true } : {}) });
    } catch (err) {
      console.error(`[whatsapp:${adapter.name}] webhook processing failed`, err);
      res.status(500).json({ error: { code: "internal", message: "Webhook processing failed" } });
    }
  });

  return router;
}
