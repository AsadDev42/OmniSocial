// Serves the built dashboard (apps/web/dist) from the API server itself, so the
// whole tool is ONE process on ONE address: what a host needs, and what Meta's
// webhook needs (a public https URL). The dashboard calls the API under /api;
// that prefix is stripped so the API keeps its plain routes (/webhooks/whatsapp,
// /ready, ...) which are also the addresses external services use.
//
// The API's own responses carry a strict default-src 'none' policy. Pages and
// assets served here get their own, still tight, policy: same-origin scripts and
// connections (incl. the live-inbox WebSocket), https product images, no framing.

import path from "node:path";
import express, { type Express, type NextFunction, type Request, type Response } from "express";

export const DASHBOARD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // React inline style attributes
  "img-src 'self' https: data: blob:", // store product photos, favicon, payment screenshots
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' ws: wss:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Paths that belong to the API: never answered with the dashboard page. */
const API_PREFIXES = ["/auth", "/webhooks", "/inbox", "/store", "/ai", "/settings", "/ready", "/health", "/metrics", "/audit", "/ws"];

/**
 * Where the dashboard can also be opened behind a website: the website forwards this path to the tool.
 * The built dashboard asks for its assets and API under it, and the tool answers it as well as
 * its own root, so both addresses work.
 */
export const DASHBOARD_PREFIX = "/whatsapp-automation-tool";

/** /whatsapp-automation-tool/assets/x.js -> /assets/x.js; the bare prefix becomes "/". */
export function stripDashboardPrefix() {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const url = req.url;
    if (
      url === DASHBOARD_PREFIX ||
      url.startsWith(`${DASHBOARD_PREFIX}/`) ||
      url.startsWith(`${DASHBOARD_PREFIX}?`)
    ) {
      const rest = url.slice(DASHBOARD_PREFIX.length);
      req.url = rest === "" || rest.startsWith("?") ? `/${rest}` : rest;
    }
    next();
  };
}

/** /api/store/products -> /store/products (what the Vite dev proxy does in development). */
export function stripApiPrefix() {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (req.url === "/api" || req.url.startsWith("/api/") || req.url.startsWith("/api?")) {
      req.url = req.url.slice("/api".length) || "/";
    }
    next();
  };
}

export function serveDashboard(app: Express, webRoot: string): void {
  const indexFile = path.join(webRoot, "index.html");
  const markDashboard = (res: Response): void => {
    res.setHeader("Content-Security-Policy", DASHBOARD_CSP);
  };

  app.use(
    express.static(webRoot, {
      index: false,
      setHeaders: (res, file) => {
        markDashboard(res);
        // Built assets carry a content hash in their name; the page itself must stay fresh.
        res.setHeader(
          "Cache-Control",
          path.basename(file) === "index.html" ? "no-cache" : "public, max-age=31536000, immutable",
        );
      },
    }),
  );

  // Single-page app: any other browser navigation gets the dashboard.
  app.get("*", (req: Request, res: Response, next: NextFunction) => {
    const isApi = API_PREFIXES.some((prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`));
    if (isApi || path.extname(req.path) !== "" || !req.accepts("html")) {
      next();
      return;
    }
    markDashboard(res);
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(indexFile);
  });
}
