// Owner inbox routes (all behind the JWT guard):
//   GET  /inbox/conversations                  conversation list, newest first
//   GET  /inbox/conversations/:id/messages     full thread, oldest first
//   POST /inbox/conversations/:id/messages     send a reply through WhatsApp
//   POST /inbox/conversations/:id/read         mark the conversation read
//   GET  /inbox/media/:mediaId                 download inbound media bytes

import { Router, type NextFunction, type Request, type Response } from "express";
import type { AuthService } from "../auth/auth.service";
import { requireAuth } from "../auth/auth.middleware";
import type { InboxService } from "./inbox.service";

function asyncRoute(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

export function inboxRouter(auth: AuthService, inbox: InboxService): Router {
  const router = Router();
  router.use(requireAuth(auth));

  router.get(
    "/conversations",
    asyncRoute(async (_req, res) => {
      const conversations = await inbox.listConversations();
      res.json({ conversations });
    }),
  );

  router.get(
    "/conversations/:id/messages",
    asyncRoute(async (req, res) => {
      const messages = await inbox.listMessages(req.params.id);
      if (messages === null) {
        res.status(404).json({ error: { code: "not_found", message: "Conversation not found" } });
        return;
      }
      res.json({ messages });
    }),
  );

  router.post(
    "/conversations/:id/messages",
    asyncRoute(async (req, res) => {
      const { body } = (req.body ?? {}) as { body?: unknown };
      if (typeof body !== "string" || body.trim() === "") {
        res.status(400).json({ error: { code: "bad_request", message: "body is required" } });
        return;
      }
      const message = await inbox.sendMessage(req.params.id, body);
      if (!message) {
        res.status(404).json({ error: { code: "not_found", message: "Conversation not found" } });
        return;
      }
      res.status(201).json({ message });
    }),
  );

  router.post(
    "/conversations/:id/mute",
    asyncRoute(async (req, res) => {
      const conversation = await inbox.setBotMuted(req.params.id, true);
      if (!conversation) {
        res.status(404).json({ error: { code: "not_found", message: "Conversation not found" } });
        return;
      }
      res.json({ conversation });
    }),
  );

  router.post(
    "/conversations/:id/unmute",
    asyncRoute(async (req, res) => {
      const conversation = await inbox.setBotMuted(req.params.id, false);
      if (!conversation) {
        res.status(404).json({ error: { code: "not_found", message: "Conversation not found" } });
        return;
      }
      res.json({ conversation });
    }),
  );

  router.post(
    "/conversations/:id/read",
    asyncRoute(async (req, res) => {
      const conversation = await inbox.markRead(req.params.id);
      if (!conversation) {
        res.status(404).json({ error: { code: "not_found", message: "Conversation not found" } });
        return;
      }
      res.json({ conversation });
    }),
  );

  router.get(
    "/media/:mediaId",
    asyncRoute(async (req, res) => {
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(req.params.mediaId)) {
        res.status(400).json({ error: { code: "bad_request", message: "Invalid media id" } });
        return;
      }
      const media = await inbox.downloadMedia(req.params.mediaId);
      res.setHeader("Content-Disposition", "attachment");
      res.status(200).type(media.mimeType).send(media.buffer);
    }),
  );

  return router;
}
