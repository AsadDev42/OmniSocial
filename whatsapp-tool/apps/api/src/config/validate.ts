// Boot-time configuration validation (Phase 5).
// The rule: a deployment must fail loudly at boot rather than run in a
// silently degraded or insecure mode. The dangerous silent modes are:
//  - production with only HALF the WhatsApp values set (the app would fall
//    back to the stub engine while the owner believes WhatsApp is live);
//  - the Cloud API engine without an app secret (webhook signature checks
//    then reject everything) or without a verify token (Meta can never
//    subscribe the webhook);
//  - production without JWT_SECRET (tokens cannot be issued or verified);
//  - AI mode "http" without its endpoint or key (every AI step would fail
//    at runtime instead of at boot);
//  - numbers that parse to NaN (ports, fees, limits).
// Warnings cover degraded-but-safe modes (stub engine outside production,
// the test fixture store backend, in-memory repositories in production).

import { whatsappConfigured, type AppConfig } from "./env";
import { isWhatsAppProviderId } from "../whatsapp/webhook-parser";
import { validInstallationScope } from "../whatsapp/intake-suppression";

export interface ConfigValidation {
  errors: string[];
  warnings: string[];
}

export function validateConfig(config: AppConfig): ConfigValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const wa = config.whatsapp;

  // Numeric sanity: a NaN here would corrupt money math or port binding.
  const numericFields: Array<[string, number]> = [
    ["PORT", config.port],
    ["STORE_DELIVERY_FEE", config.store.deliveryFee],
    ["STORE_FREE_DELIVERY_ABOVE", config.store.freeDeliveryAbove],
    ["AI_PAYMENT_FRESHNESS_MINUTES", config.ai.paymentFreshnessMinutes],
    ["AI_AMOUNT_TOLERANCE", config.ai.amountTolerance],
    ["RATE_LIMIT_LOGIN_MAX", config.hardening.loginRateMax],
    ["RATE_LIMIT_WEBHOOK_MAX", config.hardening.webhookRateMax],
    ["RATE_LIMIT_API_MAX", config.hardening.apiRateMax],
    ["MEDIA_MAX_BYTES", config.hardening.mediaMaxBytes],
  ];
  for (const [name, value] of numericFields) {
    if (!Number.isFinite(value) || value < 0) {
      errors.push(`${name} must be a non-negative number (got ${String(value)})`);
    }
  }
  if (config.port < 1 || config.port > 65535) {
    errors.push(`PORT must be between 1 and 65535 (got ${config.port})`);
  }

  // WhatsApp engine selection must be all-or-nothing.
  const hasToken = Boolean(wa.token);
  const hasPhoneId = Boolean(wa.phoneNumberId);
  if (hasToken !== hasPhoneId) {
    errors.push(
      "WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID must be set together; " +
        "with only one of them the app cannot connect and would silently use the stub engine",
    );
  }
  if (wa.strictWebhookBinding && (!hasToken || !isWhatsAppProviderId(wa.businessAccountId) ||
      !isWhatsAppProviderId(wa.phoneNumberId))) {
    errors.push("Strict WhatsApp webhook binding requires a configured token and valid business account and phone-number IDs.");
  }
  if (wa.strictWebhookBinding && (!wa.strictInstallation || !validInstallationScope(wa.strictInstallation))) {
    errors.push("Strict WhatsApp intake requires OMNI_WHATSAPP_WORKSPACE_ID and OMNI_WHATSAPP_INSTALLATION_ID.");
  }
  if (wa.strictWebhookBinding && !config.databaseUrl) {
    errors.push("Strict WhatsApp intake requires DATABASE_URL for durable opt-out storage.");
  }
  if (whatsappConfigured(config)) {
    if (!wa.appSecret) {
      errors.push(
        "WHATSAPP_APP_SECRET is required with the Cloud API engine: without it every webhook signature check fails",
      );
    }
    if (!wa.verifyToken) {
      errors.push(
        "WHATSAPP_VERIFY_TOKEN is required with the Cloud API engine: Meta cannot subscribe the webhook without it",
      );
    }
  } else if (config.isProduction) {
    warnings.push(
      "WhatsApp runs on the STUB engine: no real number is connected yet. Connect your number in Settings",
    );
  } else {
    warnings.push("WhatsApp stub engine in use (development mode). Connect your number in Settings");
  }

  // Auth.
  if (!config.jwtSecret) {
    if (config.isProduction) {
      errors.push("JWT_SECRET is required in production: login tokens cannot be issued or verified without it");
    } else {
      warnings.push("JWT_SECRET is not set: dashboard login is disabled until it is provided");
    }
  } else if (config.isProduction && config.jwtSecret.length < 32) {
    errors.push("JWT_SECRET must be at least 32 characters in production");
  }
  if (!config.owner.email || !config.owner.password) {
    warnings.push(
      "OWNER_EMAIL/OWNER_PASSWORD not set: no owner account is seeded on first boot (an existing database keeps its owner)",
    );
  }

  // AI providers.
  if (config.ai.mode === "http") {
    if (!config.ai.apiBaseUrl) {
      errors.push("AI_API_BASE_URL is required when AI_PROVIDER_MODE=http");
    }
    if (!config.ai.apiKey) {
      errors.push("AI_API_KEY is required when AI_PROVIDER_MODE=http");
    }
  }

  // Store backend.
  if (config.store.apiBaseUrl && !config.store.apiKey) {
    warnings.push("STORE_API_BASE_URL is set without STORE_API_KEY: the store backend may reject catalogue and order calls");
  }
  if (!config.store.apiBaseUrl) {
    warnings.push(STORE_FIXTURE_WARNING);
  }

  // Persistence.
  if (!config.databaseUrl && config.isProduction) {
    warnings.push("DATABASE_URL is not set in production: in-memory repositories lose all data on restart");
  }

  return { errors, warnings };
}

/**
 * Boot-time warning while no store is configured by environment. /ready drops
 * it once the owner has connected a real store from the dashboard.
 */
export const STORE_FIXTURE_WARNING =
  "Store backend is the built-in TEST fixture (no store connected): products and prices are test data";

/** Throws with the full error list when the configuration is not bootable. */
export function assertValidConfig(config: AppConfig): ConfigValidation {
  const result = validateConfig(config);
  if (result.errors.length > 0) {
    throw new Error(
      `Invalid configuration (${result.errors.length} problem(s)):\n - ${result.errors.join("\n - ")}`,
    );
  }
  return result;
}
