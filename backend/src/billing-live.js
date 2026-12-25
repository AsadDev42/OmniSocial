'use strict';

// PZ-120: Opt-In SaaS Billing Entitlements, Live Stripe Webhooks & RevenueCat Mobile IAP
// HARD $0 SELF-HOSTED DEFAULT:
//   When OMNI_SAAS_BILLING !== '1', getWorkspaceEntitlements() ALWAYS returns:
//   { plan: 'self_hosted_unlimited', unlimited: true, priceMonthlyUsd: 0, ... }
//   with zero paid walls or billing enforcement.

const crypto = require('node:crypto');
const { rollbackIfActive } = require('./sqlite-transactions');

const DEFAULT_STRIPE_TOLERANCE_SECONDS = 300; // 5 minutes

/* Starter and Pro say what website/pricing.html says. A test compares them. */
const SAAS_PLAN_TIERS = Object.freeze({
  free: Object.freeze({
    plan: 'free',
    unlimited: false,
    priceMonthlyUsd: 0,
    limits: Object.freeze({
      channels: 3,
      seats: 1,
      webhooks: 2,
      monthlyPosts: 30,
      whiteLabel: false,
      sso: false,
      embedApi: false,
    }),
  }),
  starter: Object.freeze({
    plan: 'starter',
    unlimited: false,
    priceMonthlyUsd: 15,
    limits: Object.freeze({
      channels: 10,
      seats: 3,
      webhooks: 10,
      monthlyPosts: 300,
      whiteLabel: false,
      sso: false,
      embedApi: false,
    }),
  }),
  pro: Object.freeze({
    plan: 'pro',
    unlimited: false,
    priceMonthlyUsd: 39,
    limits: Object.freeze({
      channels: 25,
      seats: null,
      webhooks: 25,
      monthlyPosts: null,
      whiteLabel: true,
      sso: false,
      embedApi: false,
    }),
  }),
  team: Object.freeze({
    plan: 'team',
    unlimited: false,
    priceMonthlyUsd: 99,
    limits: Object.freeze({
      channels: 100,
      seats: 25,
      webhooks: 50,
      monthlyPosts: 10000,
      whiteLabel: true,
      sso: true,
      embedApi: true,
    }),
  }),
  enterprise: Object.freeze({
    plan: 'enterprise',
    unlimited: true,
    priceMonthlyUsd: 299,
    limits: Object.freeze({
      channels: null,
      seats: null,
      webhooks: null,
      monthlyPosts: null,
      whiteLabel: true,
      sso: true,
      embedApi: true,
    }),
  }),
});

function isSaasBillingEnabled(env = process.env) {
  return String((env && env.OMNI_SAAS_BILLING) || '').trim() === '1';
}

function sha256Hex(raw) {
  return crypto.createHash('sha256').update(Buffer.isBuffer(raw) ? raw : String(raw || ''), 'utf8').digest('hex');
}

function normalizePlanName(raw, fallback = 'free') {
  const clean = String(raw || '').trim().toLowerCase();
  if (Object.hasOwn(SAAS_PLAN_TIERS, clean)) return clean;
  if (clean.includes('enterprise')) return 'enterprise';
  if (clean.includes('team')) return 'team';
  if (clean.includes('pro')) return 'pro';
  if (clean.includes('starter') || clean.includes('essentials')) return 'starter';
  return fallback;
}

function getWorkspaceEntitlements(db, workspaceId, env = process.env) {
  // HARD $0 SELF-HOSTED DEFAULT
  if (!isSaasBillingEnabled(env)) {
    return {
      plan: 'self_hosted_unlimited',
      unlimited: true,
      priceMonthlyUsd: 0,
      saasBillingEnabled: false,
      status: 'active',
      provider: 'self_hosted',
      workspaceId: Number(workspaceId) || null,
      limits: {
        channels: null,
        seats: null,
        webhooks: null,
        monthlyPosts: null,
        whiteLabel: true,
        sso: true,
        embedApi: true,
      },
    };
  }

  const wsId = Number(workspaceId);
  const sub = Number.isInteger(wsId) && wsId > 0
    ? db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(wsId)
    : null;

  const isEntitledStatus = sub && ['active', 'trialing'].includes(sub.status);
  const tierKey = isEntitledStatus ? normalizePlanName(sub.plan, 'free') : 'free';
  const tier = SAAS_PLAN_TIERS[tierKey] || SAAS_PLAN_TIERS.free;

  return {
    plan: tier.plan,
    unlimited: tier.unlimited,
    priceMonthlyUsd: isEntitledStatus && Number.isFinite(sub.price_monthly_usd) && sub.price_monthly_usd > 0
      ? Number(sub.price_monthly_usd)
      : tier.priceMonthlyUsd,
    saasBillingEnabled: true,
    status: sub ? sub.status : 'active',
    provider: sub ? sub.provider : 'self_hosted',
    workspaceId: wsId || null,
    currentPeriodEnd: (sub && sub.current_period_end) || null,
    cancelAtPeriodEnd: sub ? Boolean(sub.cancel_at_period_end) : false,
    limits: {
      channels: isEntitledStatus && sub.channels_limit !== null && sub.channels_limit !== undefined
        ? Number(sub.channels_limit) : tier.limits.channels,
      seats: isEntitledStatus && sub.seats_limit !== null && sub.seats_limit !== undefined
        ? Number(sub.seats_limit) : tier.limits.seats,
      webhooks: isEntitledStatus && sub.webhooks_limit !== null && sub.webhooks_limit !== undefined
        ? Number(sub.webhooks_limit) : tier.limits.webhooks,
      monthlyPosts: isEntitledStatus && sub.monthly_posts_limit !== null && sub.monthly_posts_limit !== undefined
        ? Number(sub.monthly_posts_limit) : tier.limits.monthlyPosts,
      whiteLabel: tier.limits.whiteLabel,
      sso: tier.limits.sso,
      embedApi: tier.limits.embedApi,
    },
  };
}

function checkWorkspaceEntitlement(db, workspaceId, featureOrResource, currentUsage = 0, env = process.env) {
  const ent = getWorkspaceEntitlements(db, workspaceId, env);
  if (ent.unlimited) {
    return {
      allowed: true,
      unlimited: true,
      plan: ent.plan,
      priceMonthlyUsd: ent.priceMonthlyUsd,
      limit: null,
      current: currentUsage,
    };
  }
  if (!Object.hasOwn(ent.limits, featureOrResource)) {
    return { allowed: false, reason: `Unknown entitlement resource "${featureOrResource}".`, plan: ent.plan };
  }
  const limitVal = ent.limits[featureOrResource];
  if (typeof limitVal === 'boolean') {
    return {
      allowed: limitVal,
      unlimited: false,
      plan: ent.plan,
      priceMonthlyUsd: ent.priceMonthlyUsd,
      reason: limitVal ? null : `Plan "${ent.plan}" does not include ${featureOrResource}.`,
    };
  }
  if (limitVal === null) {
    return { allowed: true, unlimited: true, plan: ent.plan, priceMonthlyUsd: ent.priceMonthlyUsd, limit: null, current: currentUsage };
  }
  const allowed = Number(currentUsage) < limitVal;
  return {
    allowed,
    unlimited: false,
    plan: ent.plan,
    priceMonthlyUsd: ent.priceMonthlyUsd,
    limit: limitVal,
    current: Number(currentUsage),
    reason: allowed ? null : `Plan "${ent.plan}" limit reached for ${featureOrResource} (${currentUsage}/${limitVal}).`,
  };
}

// ---- Timing-Safe Stripe-Signature HMAC-SHA256 Signing & Verification ----

function createStripeSignatureHeader(rawBody, webhookSecret, timestampSec = Math.floor(Date.now() / 1000)) {
  const payload = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody ?? '');
  const ts = String(Math.floor(timestampSec));
  const sig = crypto
    .createHmac('sha256', String(webhookSecret))
    .update(`${ts}.${payload}`, 'utf8')
    .digest('hex');
  return `t=${ts},v1=${sig}`;
}

function verifyStripeSignature(rawBody, signatureHeader, webhookSecret, {
  toleranceSeconds = DEFAULT_STRIPE_TOLERANCE_SECONDS,
  nowSec = Math.floor(Date.now() / 1000),
} = {}) {
  if (!webhookSecret || typeof webhookSecret !== 'string') {
    return { valid: false, reason: 'missing_webhook_secret' };
  }
  if (typeof signatureHeader !== 'string' || !signatureHeader.trim()) {
    return { valid: false, reason: 'missing_signature_header' };
  }
  const payload = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : (typeof rawBody === 'string' ? rawBody : null);
  if (payload === null) {
    return { valid: false, reason: 'missing_raw_body' };
  }

  let timestamp = null;
  const v1Sigs = [];
  for (const part of signatureHeader.split(',')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === 't' && /^\d+$/.test(val)) {
      timestamp = Number(val);
    } else if (key === 'v1' && /^[0-9a-f]{64}$/i.test(val)) {
      v1Sigs.push(val.toLowerCase());
    }
  }

  if (timestamp === null || v1Sigs.length === 0) {
    return { valid: false, reason: 'malformed_signature_header' };
  }

  const age = Math.abs(nowSec - timestamp);
  if (age > toleranceSeconds) {
    return { valid: false, reason: 'timestamp_outside_tolerance', timestamp, ageSeconds: age };
  }

  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${payload}`, 'utf8')
    .digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  let matched = false;
  for (const sigHex of v1Sigs) {
    const sigBuf = Buffer.from(sigHex, 'hex');
    if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      matched = true;
      break;
    }
  }

  if (!matched) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  return { valid: true, timestamp };
}

function upsertWorkspaceSubscription(db, {
  workspaceId,
  plan,
  status,
  provider,
  externalCustomerId = '',
  externalSubscriptionId = '',
  currentPeriodEnd = null,
  cancelAtPeriodEnd = false,
  metadata = {},
  now = new Date(),
}) {
  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId < 1) return null;
  const wsExists = db.prepare('SELECT id FROM workspaces WHERE id = ?').get(wsId);
  if (!wsExists) return null;

  const cleanPlan = normalizePlanName(plan, 'free');
  const tier = SAAS_PLAN_TIERS[cleanPlan] || SAAS_PLAN_TIERS.free;
  const cleanStatus = ['active', 'trialing', 'past_due', 'canceled', 'incomplete', 'paused'].includes(status)
    ? status
    : 'active';
  const nowIso = now.toISOString();

  db.prepare(
    `INSERT INTO workspace_subscriptions (
       workspace_id, plan, status, provider, external_customer_id, external_subscription_id,
       seats_limit, channels_limit, webhooks_limit, monthly_posts_limit, price_monthly_usd,
       current_period_end, cancel_at_period_end, metadata_json, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(workspace_id) DO UPDATE SET
       plan = excluded.plan,
       status = excluded.status,
       provider = excluded.provider,
       external_customer_id = CASE WHEN excluded.external_customer_id != '' THEN excluded.external_customer_id ELSE workspace_subscriptions.external_customer_id END,
       external_subscription_id = CASE WHEN excluded.external_subscription_id != '' THEN excluded.external_subscription_id ELSE workspace_subscriptions.external_subscription_id END,
       seats_limit = excluded.seats_limit,
       channels_limit = excluded.channels_limit,
       webhooks_limit = excluded.webhooks_limit,
       monthly_posts_limit = excluded.monthly_posts_limit,
       price_monthly_usd = excluded.price_monthly_usd,
       current_period_end = COALESCE(excluded.current_period_end, workspace_subscriptions.current_period_end),
       cancel_at_period_end = excluded.cancel_at_period_end,
       metadata_json = excluded.metadata_json,
       updated_at = excluded.updated_at`
  ).run(
    wsId,
    cleanPlan,
    cleanStatus,
    provider,
    String(externalCustomerId || ''),
    String(externalSubscriptionId || ''),
    tier.limits.seats,
    tier.limits.channels,
    tier.limits.webhooks,
    tier.limits.monthlyPosts,
    cleanStatus === 'canceled' ? 0 : tier.priceMonthlyUsd,
    currentPeriodEnd,
    cancelAtPeriodEnd ? 1 : 0,
    JSON.stringify(metadata || {}),
    nowIso,
    nowIso
  );

  return db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(wsId);
}

function extractWorkspaceIdFromStripeObj(db, obj) {
  const meta = (obj && obj.metadata) || {};
  const candidates = [meta.workspace_id, meta.workspaceId, obj && obj.client_reference_id];
  for (const c of candidates) {
    if (c !== undefined && c !== null && /^\d+$/.test(String(c).trim())) {
      const n = Number(String(c).trim());
      if (Number.isInteger(n) && n >= 1) return n;
    }
  }
  const subId = (obj && (obj.subscription || (obj.object === 'subscription' ? obj.id : ''))) || '';
  if (subId) {
    const existing = db.prepare('SELECT workspace_id FROM workspace_subscriptions WHERE external_subscription_id = ?')
      .get(String(subId));
    if (existing) return existing.workspace_id;
  }
  const custId = (obj && obj.customer) || '';
  if (custId) {
    const existing = db.prepare('SELECT workspace_id FROM workspace_subscriptions WHERE external_customer_id = ?')
      .get(String(custId));
    if (existing) return existing.workspace_id;
  }
  return null;
}

function processStripeWebhook(db, {
  rawBody,
  signatureHeader,
  env = process.env,
  toleranceSeconds = DEFAULT_STRIPE_TOLERANCE_SECONDS,
  now = () => new Date(),
} = {}) {
  if (!isSaasBillingEnabled(env)) {
    return {
      ok: false,
      status: 403,
      code: 'SAAS_BILLING_DISABLED',
      error: 'SaaS billing webhooks are disabled (set OMNI_SAAS_BILLING=1 to enable).',
    };
  }

  const secret = String(env.STRIPE_WEBHOOK_SECRET || '').trim();
  const nowDate = now();
  const verify = verifyStripeSignature(rawBody, signatureHeader, secret, {
    toleranceSeconds,
    nowSec: Math.floor(nowDate.getTime() / 1000),
  });
  if (!verify.valid) {
    return {
      ok: false,
      status: 400,
      code: `STRIPE_${String(verify.reason || 'INVALID_SIGNATURE').toUpperCase()}`,
      error: `Invalid Stripe webhook signature (${verify.reason}).`,
    };
  }

  let event;
  try {
    event = JSON.parse(Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody));
  } catch {
    return { ok: false, status: 400, code: 'INVALID_JSON', error: 'Stripe webhook payload is not valid JSON.' };
  }

  const eventId = typeof event.id === 'string' ? event.id.trim() : '';
  const eventType = typeof event.type === 'string' ? event.type.trim() : '';
  if (!eventId || !eventType) {
    return { ok: false, status: 400, code: 'MALFORMED_EVENT', error: 'Stripe event requires id and type.' };
  }

  const obj = (event.data && event.data.object) || {};
  const workspaceId = extractWorkspaceIdFromStripeObj(db, obj);
  const payloadHash = sha256Hex(rawBody);
  const nowIso = nowDate.toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const insertEvent = db.prepare(
      `INSERT OR IGNORE INTO stripe_webhook_events (
         event_id, provider, event_type, workspace_id, payload_hash, status, received_at
       ) VALUES (?, 'stripe', ?, ?, ?, 'processed', ?)`
    ).run(eventId, eventType, workspaceId, payloadHash, nowIso);

    if (insertEvent.changes === 0) {
      db.exec('COMMIT');
      return {
        ok: true,
        status: 200,
        idempotent_replay: true,
        event_id: eventId,
        event_type: eventType,
        workspace_id: workspaceId,
      };
    }

    let applied = false;
    let subscription = null;
    const meta = (obj && obj.metadata) || {};
    const periodEndIso = Number.isFinite(obj.current_period_end)
      ? new Date(Number(obj.current_period_end) * 1000).toISOString()
      : null;

    if (workspaceId) {
      if (eventType === 'checkout.session.completed') {
        subscription = upsertWorkspaceSubscription(db, {
          workspaceId,
          plan: meta.plan || 'pro',
          status: 'active',
          provider: 'stripe',
          externalCustomerId: obj.customer || '',
          externalSubscriptionId: obj.subscription || '',
          currentPeriodEnd: periodEndIso,
          metadata: { stripe_session_id: obj.id || '' },
          now: nowDate,
        });
        applied = Boolean(subscription);
      } else if (eventType === 'customer.subscription.created' || eventType === 'customer.subscription.updated') {
        const subPlan = meta.plan
          || (obj.items && obj.items.data && obj.items.data[0] && obj.items.data[0].price && obj.items.data[0].price.lookup_key)
          || 'pro';
        subscription = upsertWorkspaceSubscription(db, {
          workspaceId,
          plan: subPlan,
          status: obj.status || 'active',
          provider: 'stripe',
          externalCustomerId: obj.customer || '',
          externalSubscriptionId: obj.id || '',
          currentPeriodEnd: periodEndIso,
          cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end),
          metadata: { stripe_event_id: eventId },
          now: nowDate,
        });
        applied = Boolean(subscription);
      } else if (eventType === 'invoice.paid' || eventType === 'invoice.payment_succeeded') {
        const existing = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
        subscription = upsertWorkspaceSubscription(db, {
          workspaceId,
          plan: (existing && existing.plan) || meta.plan || 'pro',
          status: 'active',
          provider: 'stripe',
          externalCustomerId: obj.customer || '',
          externalSubscriptionId: obj.subscription || '',
          currentPeriodEnd: periodEndIso,
          metadata: { last_invoice_id: obj.id || '' },
          now: nowDate,
        });
        applied = Boolean(subscription);
      } else if (eventType === 'invoice.payment_failed') {
        const existing = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
        if (existing) {
          db.prepare('UPDATE workspace_subscriptions SET status = ?, updated_at = ? WHERE workspace_id = ?')
            .run('past_due', nowIso, workspaceId);
          subscription = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
          applied = true;
        }
      } else if (eventType === 'customer.subscription.deleted') {
        subscription = upsertWorkspaceSubscription(db, {
          workspaceId,
          plan: 'free',
          status: 'canceled',
          provider: 'stripe',
          externalCustomerId: obj.customer || '',
          externalSubscriptionId: obj.id || '',
          cancelAtPeriodEnd: false,
          metadata: { canceled_event_id: eventId },
          now: nowDate,
        });
        applied = Boolean(subscription);
      } else {
        db.prepare('UPDATE stripe_webhook_events SET status = ? WHERE event_id = ?').run('ignored', eventId);
      }
    } else {
      db.prepare('UPDATE stripe_webhook_events SET status = ? WHERE event_id = ?').run('ignored', eventId);
    }

    db.exec('COMMIT');
    return {
      ok: true,
      status: 200,
      idempotent_replay: false,
      applied,
      event_id: eventId,
      event_type: eventType,
      workspace_id: workspaceId,
      subscription,
    };
  } catch (err) {
    rollbackIfActive(db);
    throw err;
  }
}

// ---- RevenueCat Mobile IAP Webhook Verification & Processing ----

function verifyRevenueCatBearer(authHeader, expectedToken) {
  if (!expectedToken || typeof expectedToken !== 'string') return false;
  if (typeof authHeader !== 'string') return false;
  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader.trim());
  if (!match) return false;
  const actual = Buffer.from(match[1], 'utf8');
  const expected = Buffer.from(expectedToken.trim(), 'utf8');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function processRevenueCatWebhook(db, {
  authHeader,
  body,
  env = process.env,
  now = () => new Date(),
} = {}) {
  if (!isSaasBillingEnabled(env)) {
    return {
      ok: false,
      status: 403,
      code: 'SAAS_BILLING_DISABLED',
      error: 'SaaS billing webhooks are disabled (set OMNI_SAAS_BILLING=1 to enable).',
    };
  }

  const expectedToken = String(env.REVENUECAT_WEBHOOK_AUTH_TOKEN || '').trim();
  if (!verifyRevenueCatBearer(authHeader, expectedToken)) {
    return {
      ok: false,
      status: 401,
      code: 'REVENUECAT_UNAUTHORIZED',
      error: 'Invalid or missing RevenueCat Authorization bearer token.',
    };
  }

  const ev = body && typeof body === 'object' ? (body.event || body) : null;
  if (!ev || typeof ev !== 'object' || !ev.id || !ev.type) {
    return { ok: false, status: 400, code: 'MALFORMED_EVENT', error: 'RevenueCat event requires id and type.' };
  }

  const rcEventId = `rc:${String(ev.id).trim()}`;
  const eventType = String(ev.type).trim().toUpperCase();
  const attrs = ev.subscriber_attributes || {};
  const rawWs = (attrs.workspace_id && attrs.workspace_id.value)
    || ev.workspace_id
    || (typeof ev.app_user_id === 'string' && /^ws_(\d+)$/.test(ev.app_user_id) ? ev.app_user_id.slice(3) : null);
  const workspaceId = rawWs && /^\d+$/.test(String(rawWs)) ? Number(rawWs) : null;

  const entitlementHint = (Array.isArray(ev.entitlement_ids) && ev.entitlement_ids[0])
    || ev.entitlement_id
    || ev.product_id
    || 'pro';
  const plan = normalizePlanName(entitlementHint, 'pro');
  const expiresIso = Number.isFinite(ev.expiration_at_ms)
    ? new Date(Number(ev.expiration_at_ms)).toISOString()
    : null;
  const nowDate = now();
  const nowIso = nowDate.toISOString();
  const payloadHash = sha256Hex(JSON.stringify(body));

  db.exec('BEGIN IMMEDIATE');
  try {
    const insert = db.prepare(
      `INSERT OR IGNORE INTO stripe_webhook_events (
         event_id, provider, event_type, workspace_id, payload_hash, status, received_at
       ) VALUES (?, 'revenuecat', ?, ?, ?, 'processed', ?)`
    ).run(rcEventId, eventType, workspaceId, payloadHash, nowIso);

    if (insert.changes === 0) {
      db.exec('COMMIT');
      return {
        ok: true,
        status: 200,
        idempotent_replay: true,
        event_id: rcEventId,
        event_type: eventType,
        workspace_id: workspaceId,
      };
    }

    let applied = false;
    let subscription = null;
    if (workspaceId) {
      if (['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION'].includes(eventType)) {
        subscription = upsertWorkspaceSubscription(db, {
          workspaceId,
          plan,
          status: 'active',
          provider: 'revenuecat',
          externalCustomerId: String(ev.app_user_id || ''),
          externalSubscriptionId: String(ev.original_transaction_id || ev.transaction_id || ev.id),
          currentPeriodEnd: expiresIso,
          cancelAtPeriodEnd: false,
          metadata: { store: ev.store || '', product_id: ev.product_id || '' },
          now: nowDate,
        });
        applied = Boolean(subscription);
      } else if (eventType === 'CANCELLATION') {
        const existing = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
        if (existing) {
          db.prepare('UPDATE workspace_subscriptions SET cancel_at_period_end = 1, updated_at = ? WHERE workspace_id = ?')
            .run(nowIso, workspaceId);
          subscription = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
          applied = true;
        }
      } else if (eventType === 'BILLING_ISSUE') {
        const existing = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
        if (existing) {
          db.prepare('UPDATE workspace_subscriptions SET status = ?, updated_at = ? WHERE workspace_id = ?')
            .run('past_due', nowIso, workspaceId);
          subscription = db.prepare('SELECT * FROM workspace_subscriptions WHERE workspace_id = ?').get(workspaceId);
          applied = true;
        }
      } else if (eventType === 'EXPIRATION') {
        subscription = upsertWorkspaceSubscription(db, {
          workspaceId,
          plan: 'free',
          status: 'canceled',
          provider: 'revenuecat',
          externalCustomerId: String(ev.app_user_id || ''),
          externalSubscriptionId: String(ev.original_transaction_id || ev.id),
          cancelAtPeriodEnd: false,
          metadata: { expired_event_id: rcEventId },
          now: nowDate,
        });
        applied = Boolean(subscription);
      } else {
        db.prepare('UPDATE stripe_webhook_events SET status = ? WHERE event_id = ?').run('ignored', rcEventId);
      }
    } else {
      db.prepare('UPDATE stripe_webhook_events SET status = ? WHERE event_id = ?').run('ignored', rcEventId);
    }

    db.exec('COMMIT');
    return {
      ok: true,
      status: 200,
      idempotent_replay: false,
      applied,
      event_id: rcEventId,
      event_type: eventType,
      workspace_id: workspaceId,
      subscription,
    };
  } catch (err) {
    rollbackIfActive(db);
    throw err;
  }
}

module.exports = {
  SAAS_PLAN_TIERS,
  DEFAULT_STRIPE_TOLERANCE_SECONDS,
  isSaasBillingEnabled,
  getWorkspaceEntitlements,
  checkWorkspaceEntitlement,
  createStripeSignatureHeader,
  verifyStripeSignature,
  verifyRevenueCatBearer,
  processStripeWebhook,
  processRevenueCatWebhook,
};
