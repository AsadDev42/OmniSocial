// GET /health — liveness endpoint used by Docker healthchecks, uptime
// monitors and the CI smoke test. It must never depend on the database,
// Redis or WhatsApp, so it stays cheap and always answers when the process is up.

import { Router } from "express";
import type { HealthResponse } from "@wat/shared";

const SERVICE_NAME = "whatsapp-automation-tool-api";
const SERVICE_VERSION = "1.0.0";

export function healthRouter(): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    const body: HealthResponse = {
      status: "ok",
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      time: new Date().toISOString(),
    };
    res.json(body);
  });

  return router;
}
