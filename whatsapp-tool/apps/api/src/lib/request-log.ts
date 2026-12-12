// Request logging middleware (Phase 5). Assigns every request a short id
// (echoed back as X-Request-Id so a user-facing error can be matched to the
// log line) and writes one structured line per completed request: method,
// path, status, duration. Bodies, query strings and headers are never
// logged — query strings can carry tokens (the webhook verify call does).

import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { createLogger } from "./logger";

const log = createLogger("http");

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

export function requestLog() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = randomUUID().slice(0, 8);
    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    const started = Date.now();
    res.on("finish", () => {
      // Health probes are constant noise in production logs; keep them at
      // debug level so real traffic stays readable.
      const level = req.path === "/health" || req.path === "/ready" ? "debug" : "info";
      log[level]("request", {
        requestId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - started,
      });
    });
    next();
  };
}
