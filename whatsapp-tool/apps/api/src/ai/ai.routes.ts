// Owner AI routes (all behind the JWT guard):
//   GET    /ai/status                          provider kinds + toggles + queue counts
//   GET    /ai/settings                        { draftMode }
//   POST   /ai/settings                        { draftMode }
//   GET    /ai/conversations/:id/settings      { autoSend }
//   POST   /ai/conversations/:id/settings      { autoSend }
//   GET    /ai/drafts?status=&conversationId=  draft queue
//   POST   /ai/drafts/:id/approve              { text? } send (optionally edited)
//   POST   /ai/drafts/:id/reject
//   GET    /ai/payments?status=                verification queue
//   GET    /ai/payments/:id
//   POST   /ai/payments/:id/approve            { note? } — the human payment gate
//   POST   /ai/payments/:id/reject             { note? }
//   GET    /ai/knowledge                       FAQ knowledge base
//   POST   /ai/knowledge
//   PUT    /ai/knowledge/:id
//   DELETE /ai/knowledge/:id
//   GET    /ai/audit                           AI audit trail (newest first)

import { Router, type NextFunction, type Request, type Response } from "express";
import type { AuthService } from "../auth/auth.service";
import { requireAuth } from "../auth/auth.middleware";
import type { Repositories } from "../db/repositories";
import { AiError, type AssistantService } from "./assistant";
import { PaymentError, type PaymentsService } from "./payments.service";
import { recordAudit } from "../ops/audit";

function asyncRoute(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

function serviceError(res: Response, err: unknown): boolean {
  if (err instanceof AiError || err instanceof PaymentError) {
    res.status(err.httpStatus).json({ error: { code: err.code, message: err.message } });
    return true;
  }
  return false;
}

export function aiRouter(
  auth: AuthService,
  assistant: AssistantService,
  payments: PaymentsService,
  repos: Repositories,
): Router {
  const router = Router();
  router.use(requireAuth(auth));

  router.get(
    "/status",
    asyncRoute(async (_req, res) => {
      res.json({ status: await assistant.status() });
    }),
  );

  router.get(
    "/settings",
    asyncRoute(async (_req, res) => {
      res.json({ settings: { draftMode: await assistant.getDraftMode() } });
    }),
  );

  router.post(
    "/settings",
    asyncRoute(async (req, res) => {
      const { draftMode } = (req.body ?? {}) as { draftMode?: boolean };
      if (typeof draftMode !== "boolean") {
        res.status(400).json({ error: { code: "bad_request", message: "draftMode (boolean) is required" } });
        return;
      }
      await assistant.setDraftMode(draftMode);
      recordAudit(repos, {
        actor: "owner",
        action: draftMode ? "settings.draft_mode_on" : "settings.draft_mode_off",
        entityType: "settings",
        entityId: "ai",
        detail: draftMode
          ? "Draft mode turned ON: the assistant drafts, the owner approves every send"
          : "Draft mode turned OFF: the assistant may auto-send within its rules",
      });
      res.json({ settings: { draftMode: await assistant.getDraftMode() } });
    }),
  );

  router.get(
    "/conversations/:id/settings",
    asyncRoute(async (req, res) => {
      res.json({ settings: { autoSend: await assistant.getAutoSend(req.params.id) } });
    }),
  );

  router.post(
    "/conversations/:id/settings",
    asyncRoute(async (req, res) => {
      const { autoSend } = (req.body ?? {}) as { autoSend?: boolean };
      if (typeof autoSend !== "boolean") {
        res.status(400).json({ error: { code: "bad_request", message: "autoSend (boolean) is required" } });
        return;
      }
      await assistant.setAutoSend(req.params.id, autoSend);
      res.json({ settings: { autoSend: await assistant.getAutoSend(req.params.id) } });
    }),
  );

  router.get(
    "/drafts",
    asyncRoute(async (req, res) => {
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const conversationId =
        typeof req.query.conversationId === "string" ? req.query.conversationId : undefined;
      const drafts = await assistant.listDrafts({
        status: status as never,
        conversationId,
      });
      res.json({ drafts });
    }),
  );

  router.post(
    "/drafts/:id/approve",
    asyncRoute(async (req, res) => {
      const { text } = (req.body ?? {}) as { text?: string };
      try {
        const draft = await assistant.approveDraft(req.params.id, text);
        recordAudit(repos, {
          actor: "owner",
          action: "ai.draft_approved",
          entityType: "draft",
          entityId: draft.id,
          detail: text ? "Draft approved with owner edits and sent" : "Draft approved and sent",
        });
        res.json({ draft });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.post(
    "/drafts/:id/reject",
    asyncRoute(async (req, res) => {
      try {
        const draft = await assistant.rejectDraft(req.params.id);
        recordAudit(repos, {
          actor: "owner",
          action: "ai.draft_rejected",
          entityType: "draft",
          entityId: draft.id,
          detail: "Draft rejected by the owner; nothing was sent",
        });
        res.json({ draft });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.get(
    "/payments",
    asyncRoute(async (req, res) => {
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const verifications = await payments.listVerifications({ status: status as never });
      res.json({ verifications });
    }),
  );

  router.get(
    "/payments/:id",
    asyncRoute(async (req, res) => {
      const verification = await payments.getVerification(req.params.id);
      if (!verification) {
        res.status(404).json({ error: { code: "not_found", message: "Payment verification not found" } });
        return;
      }
      res.json({ verification });
    }),
  );

  router.post(
    "/payments/:id/approve",
    asyncRoute(async (req, res) => {
      const { note } = (req.body ?? {}) as { note?: string };
      try {
        const verification = await payments.approve(req.params.id, note);
        recordAudit(repos, {
          actor: "owner",
          action: "payment.approved",
          entityType: "payment_verification",
          entityId: verification.id,
          detail: "Owner confirmed the payment; the order may now be created",
        });
        res.json({ verification });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.post(
    "/payments/:id/reject",
    asyncRoute(async (req, res) => {
      const { note } = (req.body ?? {}) as { note?: string };
      try {
        const verification = await payments.reject(req.params.id, note);
        recordAudit(repos, {
          actor: "owner",
          action: "payment.rejected",
          entityType: "payment_verification",
          entityId: verification.id,
          detail: "Owner rejected the payment claim; no order was created",
        });
        res.json({ verification });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.get(
    "/knowledge",
    asyncRoute(async (_req, res) => {
      res.json({ entries: await assistant.listKnowledge() });
    }),
  );

  router.post(
    "/knowledge",
    asyncRoute(async (req, res) => {
      const body = (req.body ?? {}) as {
        title?: string;
        content?: string;
        tags?: string[];
        active?: boolean;
      };
      try {
        const entry = await assistant.createKnowledge({
          title: body.title ?? "",
          content: body.content ?? "",
          tags: Array.isArray(body.tags) ? body.tags : undefined,
          active: body.active,
        });
        res.status(201).json({ entry });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.put(
    "/knowledge/:id",
    asyncRoute(async (req, res) => {
      const body = (req.body ?? {}) as {
        title?: string;
        content?: string;
        tags?: string[];
        active?: boolean;
      };
      try {
        const entry = await assistant.updateKnowledge(req.params.id, {
          title: body.title,
          content: body.content,
          tags: Array.isArray(body.tags) ? body.tags : undefined,
          active: body.active,
        });
        res.json({ entry });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.delete(
    "/knowledge/:id",
    asyncRoute(async (req, res) => {
      try {
        await assistant.deleteKnowledge(req.params.id);
        res.json({ deleted: true });
      } catch (err) {
        if (!serviceError(res, err)) throw err;
      }
    }),
  );

  router.get(
    "/audit",
    asyncRoute(async (_req, res) => {
      const entries = await repos.aiAudit.list({ limit: 200 });
      res.json({ entries });
    }),
  );

  return router;
}
