// Owner settings routes (all behind the JWT guard):
//   GET    /settings                 everything the Settings page shows (no secrets)
//   POST   /settings/whatsapp/check  ask Meta whether the token and number work (saves nothing)
//   PUT    /settings/whatsapp        check, save, go live, sync the catalogue
//   DELETE /settings/whatsapp        disconnect the number
//   POST   /settings/ai/check        one-line test request to the AI provider
//   PUT    /settings/ai              check, save, switch the assistant to it
//   DELETE /settings/ai              disconnect the AI provider
//   PUT    /settings/business        store name, delivery fee, payment-check limits
//   PUT    /settings/automation      { mode: "review" | "auto" }
//   GET    /settings/catalog         the WhatsApp (Meta) catalogue + every store product with its state
//   POST   /settings/catalog/check   { catalogId } ask Meta whether it can be read (saves nothing)
//   PUT    /settings/catalog         { catalogId, productUrlTemplate? } save it and switch it on for the number
//   DELETE /settings/catalog         forget it here (products already in Meta stay there)
//   POST   /settings/catalog/add     { productIds: string[] } or { all: true }
//   POST   /settings/catalog/remove  { productIds: string[] } or { all: true }
//   POST   /settings/catalog/refresh read what Meta really holds

import { Router, type NextFunction, type Request, type Response } from "express";
import type { AutomationMode } from "@wat/shared";
import type { AuthService } from "../auth/auth.service";
import { requireAuth } from "../auth/auth.middleware";
import { HttpError } from "../lib/http-error";
import type { AiInput, RuntimeSettingsService, WhatsAppInput } from "./runtime-settings";
import type { CatalogSelection, WhatsAppCatalogService } from "./whatsapp-catalog";

function forwardErrors(
  handler: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

/** Keeps only string fields from an untrusted JSON body. */
function strings<K extends string>(body: unknown, keys: readonly K[]): Partial<Record<K, string>> {
  const source = (body ?? {}) as Record<string, unknown>;
  const out: Partial<Record<K, string>> = {};
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

const WHATSAPP_FIELDS = ["token", "phoneNumberId", "businessAccountId", "appSecret", "verifyToken"] as const;
const AI_FIELDS = ["baseUrl", "apiKey", "chatModel", "sttModel", "ttsModel", "ttsVoice", "visionModel", "ocrModel"] as const;

/** Which products a catalogue call is about: the ones listed, or all of them. */
function catalogSelection(body: unknown): CatalogSelection {
  const { productIds, all } = (body ?? {}) as { productIds?: unknown; all?: unknown };
  if (all === true) return { all: true };
  if (Array.isArray(productIds) && productIds.length > 0 && productIds.every((id) => typeof id === "string")) {
    return { productIds: (productIds as string[]).slice(0, 500) };
  }
  throw new HttpError("bad_request", 400, "Choose at least one product");
}

export function settingsRouter(auth: AuthService, settings: RuntimeSettingsService, whatsappCatalog: WhatsAppCatalogService): Router {
  const router = Router();
  router.use(requireAuth(auth));

  router.get(
    "/",
    forwardErrors(async (_req, res) => {
      res.json({ settings: await settings.snapshot() });
    }),
  );

  router.post(
    "/whatsapp/check",
    forwardErrors(async (req, res) => {
      res.json({ result: await settings.checkWhatsApp(strings(req.body, WHATSAPP_FIELDS) as WhatsAppInput) });
    }),
  );

  router.put(
    "/whatsapp",
    forwardErrors(async (req, res) => {
      res.json(await settings.connectWhatsApp(strings(req.body, WHATSAPP_FIELDS)));
    }),
  );

  router.delete(
    "/whatsapp",
    forwardErrors(async (_req, res) => {
      res.json({ whatsapp: await settings.disconnectWhatsApp() });
    }),
  );

  router.post(
    "/ai/check",
    forwardErrors(async (req, res) => {
      res.json({ result: await settings.checkAi(strings(req.body, AI_FIELDS) as AiInput) });
    }),
  );

  router.put(
    "/ai",
    forwardErrors(async (req, res) => {
      res.json({ ai: await settings.connectAi(strings(req.body, AI_FIELDS) as AiInput) });
    }),
  );

  router.delete(
    "/ai",
    forwardErrors(async (_req, res) => {
      res.json({ ai: await settings.disconnectAi() });
    }),
  );

  router.put(
    "/business",
    forwardErrors(async (req, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      res.json({ business: await settings.saveBusiness(body) });
    }),
  );

  router.put(
    "/automation",
    forwardErrors(async (req, res) => {
      const mode = (req.body as { mode?: unknown } | undefined)?.mode;
      if (mode !== "review" && mode !== "auto") {
        throw new HttpError("bad_request", 400, 'mode must be "review" or "auto"');
      }
      res.json({ automation: await settings.setAutomation(mode as AutomationMode) });
    }),
  );

  router.get(
    "/catalog",
    forwardErrors(async (_req, res) => {
      res.json({ catalog: whatsappCatalog.view(), products: await whatsappCatalog.products() });
    }),
  );

  router.post(
    "/catalog/check",
    forwardErrors(async (req, res) => {
      const { catalogId } = strings(req.body, ["catalogId"] as const);
      res.json({ result: await whatsappCatalog.check(catalogId ?? "") });
    }),
  );

  router.put(
    "/catalog",
    forwardErrors(async (req, res) => {
      const { catalogId, productUrlTemplate } = strings(req.body, ["catalogId", "productUrlTemplate"] as const);
      res.json(await whatsappCatalog.connect({ catalogId: catalogId ?? "", productUrlTemplate }));
    }),
  );

  router.delete(
    "/catalog",
    forwardErrors(async (_req, res) => {
      res.json({ catalog: await whatsappCatalog.disconnect() });
    }),
  );

  router.post(
    "/catalog/add",
    forwardErrors(async (req, res) => {
      const change = await whatsappCatalog.add(catalogSelection(req.body));
      res.json({ change, catalog: whatsappCatalog.view(), products: await whatsappCatalog.products() });
    }),
  );

  router.post(
    "/catalog/remove",
    forwardErrors(async (req, res) => {
      const change = await whatsappCatalog.remove(catalogSelection(req.body));
      res.json({ change, catalog: whatsappCatalog.view(), products: await whatsappCatalog.products() });
    }),
  );

  router.post(
    "/catalog/refresh",
    forwardErrors(async (_req, res) => {
      const result = await whatsappCatalog.refresh();
      res.json({ result, catalog: whatsappCatalog.view(), products: await whatsappCatalog.products() });
    }),
  );

  return router;
}
