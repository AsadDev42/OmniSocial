// Express middleware that guards owner-only routes with the JWT issued at
// login. Authorization rule for this tool: a single owner account, default deny.

import type { NextFunction, Request, Response } from "express";
import type { AuthService, AuthUser } from "./auth.service";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(auth: AuthService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.header("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    const user = token ? auth.verifyToken(token) : null;
    if (!user) {
      res.status(401).json({ error: { code: "unauthorized", message: "Login required" } });
      return;
    }
    req.user = user;
    next();
  };
}
