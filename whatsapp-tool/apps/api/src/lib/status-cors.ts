// CORS for the two public status routes only (GET /health and GET /ready), so
// the OmniSocial tool can show "running / stub / live" without a server of its
// own in between. Nothing else gets CORS: login, inbox, orders and settings stay
// same-origin. /health and /ready never return tokens, URLs or customer data.
//
// Allowed origins: any localhost / 127.0.0.1 port, plus the comma separated list
// in STATUS_CORS_ORIGINS (for example the hosted OmniSocial address).

import type { NextFunction, Request, Response } from "express";

const STATUS_PATHS = new Set(["/health", "/ready"]);
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/;

export function parseStatusOrigins(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter((s) => /^https?:\/\/[^\s/]+$/.test(s));
}

export function isStatusOriginAllowed(origin: string, extra: string[]): boolean {
  return LOCAL_ORIGIN.test(origin) || extra.includes(origin);
}

export function statusCors(rawExtraOrigins: string | undefined = process.env.STATUS_CORS_ORIGINS) {
  const extra = parseStatusOrigins(rawExtraOrigins);
  return (req: Request, res: Response, next: NextFunction): void => {
    const origin = req.headers.origin;
    if (!origin || !STATUS_PATHS.has(req.path) || (req.method !== "GET" && req.method !== "OPTIONS")) {
      next();
      return;
    }
    if (isStatusOriginAllowed(origin, extra)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "GET");
        res.setHeader("Access-Control-Max-Age", "600");
        res.status(204).end();
        return;
      }
    }
    next();
  };
}
