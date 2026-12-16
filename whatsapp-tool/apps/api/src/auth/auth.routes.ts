// Auth routes: POST /auth/login and GET /auth/me.
// Login verifies against the users table and returns a JWT; bad credentials
// get a plain 401 with no hint about which part was wrong.

import { Router } from "express";
import type { AuthService } from "./auth.service";
import { requireAuth } from "./auth.middleware";
import type { Repositories } from "../db/repositories";
import { recordAudit } from "../ops/audit";
import { createLogger } from "../lib/logger";

const log = createLogger("auth");

export function authRouter(auth: AuthService, repos?: Repositories): Router {
  const router = Router();

  router.post("/login", async (req, res) => {
    const { email, password } = (req.body ?? {}) as { email?: unknown; password?: unknown };
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      res.status(400).json({ error: { code: "bad_request", message: "email and password are required" } });
      return;
    }
    if (email.length > 320 || password.length > 128) {
      res.status(400).json({ error: { code: "bad_request", message: "email or password is too long" } });
      return;
    }
    try {
      const result = await auth.login(email, password);
      if (!result) {
        if (repos) {
          recordAudit(repos, {
            actor: "system",
            action: "auth.login_failed",
            entityType: "user",
            entityId: email,
            detail: "Dashboard login rejected (bad credentials)",
          });
        }
        res.status(401).json({ error: { code: "invalid_credentials", message: "Email or password is incorrect" } });
        return;
      }
      if (repos) {
        recordAudit(repos, {
          actor: "owner",
          action: "auth.login",
          entityType: "user",
          entityId: result.user.id,
          detail: "Dashboard login succeeded",
        });
      }
      res.json(result);
    } catch (err) {
      log.error("login failed", { error: err });
      res.status(500).json({ error: { code: "internal", message: "Login failed" } });
    }
  });

  router.get("/me", requireAuth(auth), (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
