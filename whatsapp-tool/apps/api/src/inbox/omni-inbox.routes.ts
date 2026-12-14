// This companion installation serves one workspace. Its database has no
// tenant column: the configured installation and workspace bind every read.
import { createHash, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import type { Repositories } from "../db/repositories";
function asyncHandler(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

const workspaceId = /^[1-9][0-9]{0,19}$/;
const installationId = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;
const conversationId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const serviceKey = /^[A-Za-z0-9._~-]{32,256}$/;
const digest = (value: string) => createHash("sha256").update(value).digest();

function safeText(value: string | undefined, limit: number) {
  return value?.slice(0, limit).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
}

export function omniInboxRouter(repos: Repositories, env: NodeJS.ProcessEnv = process.env) {
  const router = Router();
  const workspace = env.OMNI_WHATSAPP_WORKSPACE_ID ?? "";
  const installation = env.OMNI_WHATSAPP_INSTALLATION_ID ?? "";
  const key = env.OMNI_WHATSAPP_SERVICE_KEY ?? "";
  const enabled = workspaceId.test(workspace) && installationId.test(installation) && serviceKey.test(key);
  const expected = digest(`Bearer ${key}`);

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!enabled) {
      res.status(404).json({ error: "Not found." });
      return;
    }
    if (req.method !== "GET") {
      res.set("Allow", "GET").status(405).json({ error: "Method not allowed." });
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

  router.get("/conversations", asyncHandler(async (_req, res) => {
    const rows = await repos.conversations.list(100);
    res.json({ conversations: rows.map(({ id, displayName, state, botMuted, lastMessageAt, unreadCount }) => ({
      id, displayName: safeText(displayName, 160), state, botMuted, lastMessageAt, unreadCount,
    })) });
  }));

  router.get("/conversations/:id/messages", asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!conversationId.test(id)) {
      res.status(400).json({ error: "Invalid conversation." });
      return;
    }
    if (!await repos.conversations.findById(id)) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const rows = await repos.messages.listByConversation(id, 100);
    res.json({ messages: rows.map(({ id, conversationId, direction, kind, body, status, timestamp }) => ({
      id, conversationId, direction, kind, body: safeText(body, 4096), status, timestamp,
    })) });
  }));

  return router;
}
