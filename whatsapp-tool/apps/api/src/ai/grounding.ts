// Grounding: the RAG-lite retrieval and the hallucination firewall.
//
// Retrieval: for a customer question we pull the relevant slice of tool
// data — catalogue products, FAQ/policy knowledge entries, the customer's
// own orders and their cart — and render it as context text. That text is
// the ONLY factual basis the chat model is given.
//
// Firewall: a drafted reply is validated against its context before it can
// be sent. Every amount-sized number in the reply must appear in the
// context (a catalogue price, an order total, a fee quoted in an FAQ, a
// size listed on a variant). Anything else is flagged, and a flagged draft
// is never auto-sent (see assistant.ts).

import type { Cart, CatalogProduct, KnowledgeEntry, LocalOrder } from "@wat/shared";
import { formatMoney } from "../store/money";

export interface CartContextTotals {
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
}

export interface AssistantContext {
  products: CatalogProduct[];
  knowledge: KnowledgeEntry[];
  orders: LocalOrder[];
  cart: Cart | null;
  cartTotals: CartContextTotals | null;
  /** Rendered context text handed to the chat model and the firewall. */
  contextText: string;
}

const STOPWORDS = new Set([
  "the", "a", "an", "is", "it", "in", "on", "of", "to", "do", "you", "have", "has",
  "what", "when", "how", "much", "me", "my", "i", "for", "and", "or", "please", "this", "that",
  "be", "as", "at", "by", "we", "he", "so", "if", "no", "am", "are", "was", "can", "our", "any",
  "ka", "ke", "ki", "ko", "se", "ye", "ya", "ho", "ha", "hi", "tu", "hai", "hain", "kya", "aap",
]);

function stemToken(token: string): string {
  if (token.length >= 5 && token.endsWith("ies")) return token.slice(0, -3) + "y";
  if (token.length >= 5 && /(?:ses|xes|zes|ches|shes)$/.test(token)) return token.slice(0, -2);
  if (token.length >= 4 && token.endsWith("s") && !/(?:ss|us|is)$/.test(token)) return token.slice(0, -1);
  return token;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t))
    .map(stemToken)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWordMatch(haystackLower: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  const pattern = clean.split(/\s+/).map(escapeRegExp).join("\\s+");
  return new RegExp(`(?:^|[^a-z0-9])${pattern}(?:$|[^a-z0-9])`, "i").test(haystackLower);
}

function scoreTokens(questionTokens: Set<string>, haystack: string): number {
  const hayTokens = new Set(tokenize(haystack));
  let score = 0;
  for (const token of questionTokens) {
    if (hayTokens.has(token)) score += 1;
  }
  return score;
}

const GENERIC_CATALOG_QUERY =
  /\b(price|prices|cost|how much|available|stock|buy|rate|rates|qeemat|keemat|qimat|kimat|kitne|kitnay|kitna|kitni|paisay|paise|catalog|catalogue|products?|items?)\b/i;

export interface RetrieveInput {
  question: string;
  products: CatalogProduct[];
  knowledge: KnowledgeEntry[];
  /** The customer's own orders, newest first (already filtered by waId). */
  orders: LocalOrder[];
  cart: Cart | null;
  cartTotals: CartContextTotals | null;
}

/** Picks the relevant slice of store data for one customer question. */
export function retrieveContext(input: RetrieveInput): AssistantContext {
  const questionTokens = new Set(tokenize(input.question));
  const questionLower = input.question.toLowerCase();

  const scoredProducts = input.products
    .filter((p) => p.active)
    .map((product) => {
      let score = scoreTokens(
        questionTokens,
        [product.name, product.description, product.category ?? "", ...product.variants.map((v) => v.label)].join(" "),
      );
      // A full product name mention is the strongest possible signal.
      if (product.name && questionLower.includes(product.name.toLowerCase())) score += 10;
      return { product, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  let products = scoredProducts.map((s) => s.product);
  if (products.length === 0 && GENERIC_CATALOG_QUERY.test(questionLower)) {
    // A generic price/availability question (English or Roman Urdu) with no named
    // product: ground the answer on the in-stock catalogue rather than nothing.
    products = input.products.filter((p) => p.active && p.inStock).slice(0, 4);
  }

  const knowledge = input.knowledge
    .filter((k) => k.active)
    .map((entry) => {
      const tagHit = entry.tags.some(
        (t) => hasWordMatch(questionLower, t) || questionTokens.has(stemToken(t.trim().toLowerCase())),
      );
      return {
        entry,
        score: scoreTokens(questionTokens, [entry.title, entry.content, ...entry.tags].join(" ")) + (tagHit ? 3 : 0),
      };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.entry);

  // Prioritize any order explicitly referenced by short ID or store order number.
  const mentionedOrders: LocalOrder[] = [];
  const otherOrders: LocalOrder[] = [];
  for (const order of input.orders) {
    const shortId = order.id.slice(0, 8).toLowerCase();
    const backendRef = order.backendRef?.trim().toLowerCase();
    const explicitlyMentioned =
      (shortId.length >= 4 && hasWordMatch(questionLower, shortId)) ||
      (backendRef ? hasWordMatch(questionLower, backendRef) : false);
    if (explicitlyMentioned) mentionedOrders.push(order);
    else otherOrders.push(order);
  }
  const orders = [...mentionedOrders, ...otherOrders].slice(0, 3);
  const contextText = buildContextText({
    products,
    knowledge,
    orders,
    cart: input.cart,
    cartTotals: input.cartTotals,
  });
  return { products, knowledge, orders, cart: input.cart, cartTotals: input.cartTotals, contextText };
}

export function buildContextText(parts: {
  products: CatalogProduct[];
  knowledge: KnowledgeEntry[];
  orders: LocalOrder[];
  cart: Cart | null;
  cartTotals: CartContextTotals | null;
}): string {
  const lines: string[] = [];
  for (const product of parts.products) {
    const variants =
      product.variants.length > 0
        ? product.variants.map((v) => `${v.label} ${formatMoney(v.price, product.currency)}`).join("; ")
        : "none";
    lines.push(
      `PRODUCT: ${product.name} | price: ${formatMoney(product.price, product.currency)} | variants: ${variants} | stock: ${product.inStock ? "in stock" : "out of stock"} | ${product.description}`,
    );
  }
  for (const entry of parts.knowledge) {
    lines.push(`FAQ: ${entry.title} — ${entry.content}`);
  }
  for (const order of parts.orders) {
    const items = order.items.map((i) => `${i.name} x${i.quantity}`).join(", ");
    const storeNumber = order.backendRef ? ` | store order number: ${order.backendRef}` : "";
    // The short reference is what the customer was given at checkout; the internal uuid means nothing to them.
    lines.push(
      `ORDER: id #${order.id.slice(0, 8).toUpperCase()}${storeNumber} | total: ${formatMoney(order.total, order.currency)} | status: ${order.status} (${ORDER_STATUS_MEANING[order.status]}) | payment: ${order.paymentStatus} | items: ${items}`,
    );
  }
  if (parts.cart && parts.cart.items.length > 0 && parts.cartTotals) {
    const items = parts.cart.items.map((i) => `${i.name} x${i.quantity}`).join(", ");
    const t = parts.cartTotals;
    lines.push(
      `CART: items: ${items} | subtotal: ${formatMoney(t.subtotal, t.currency)} | delivery: ${formatMoney(t.deliveryFee, t.currency)} | total: ${formatMoney(t.total, t.currency)}`,
    );
  }
  return lines.join("\n");
}

/**
 * What each order status means for the customer, kept next to the status so the
 * assistant answers "where is my order?" with the real state and never guesses.
 * The status itself is kept in step with the store's admin panel.
 */
const ORDER_STATUS_MEANING: Record<LocalOrder["status"], string> = {
  pending: "received, waiting for the store to confirm it",
  confirmed: "confirmed by the store and being prepared",
  shipped: "handed over for delivery",
  delivered: "delivered",
  cancelled: "cancelled, the order will not be delivered",
};

/** System prompt shared by every chat provider (fixture and HTTP). */
export const ASSISTANT_SYSTEM_PROMPT = [
  "You are the customer assistant for a store on WhatsApp.",
  "Answer ONLY from the store context provided with the question: product names, prices, stock, delivery and policy facts, and the customer's own orders and cart.",
  "Never invent a price, a stock state, a delivery promise or an order status. Never mention a product that is not in the context.",
  `If the context does not answer the question, reply with exactly ${"HANDOVER"} and nothing else.`,
  "Most customers are Pakistani women. Reply in Roman Urdu (Urdu written in English letters, e.g. 'Ji, yeh product stock mein hai'), the way people normally chat on WhatsApp in Pakistan, unless the customer clearly writes in English, then reply in simple English.",
  "Be warm, polite and respectful (use 'aap'), and keep replies short. Copy product names, prices, order numbers and statuses exactly as they appear in the context.",
].join(" ");

export function buildChatMessages(question: string, contextText: string): Array<{
  role: "system" | "user" | "assistant";
  content: string;
}> {
  return [
    { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Customer question:\n${question}\n\nStore context (the only facts you may use):\n${contextText || "(no matching store data)"}`,
    },
  ];
}

interface ExtractedNumber {
  value: number;
  index: number;
  end: number;
  hasMagnitude: boolean;
  hasCommercialAffix: boolean;
}

const CURRENCY_BEFORE = /(?:pkr|rs\.?|rupees?|usd|aed|gbp|eur|\$|€|£)\s*$/i;
const CURRENCY_OR_PCT_AFTER = /^\s*(?:(?:pkr|rs\.?|rupees?|usd|aed|gbp|eur|percent)\b|\$|€|£|%)/i;

/**
 * Normalizes Urdu/Extended Arabic-Indic (۰-۹), Arabic-Indic (٠-٩), and
 * Fullwidth (０-９) numerals to ASCII 0-9 while preserving 1:1 character offsets.
 */
function normalizeLocalizedDigits(text: string): string {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    return String(code - 0xff10);
  });
}

function magnitudeMultiplier(raw?: string): number {
  const m = raw?.toLowerCase();
  if (!m) return 1;
  if (m === "k" || m === "hazar" || m === "hazaar" || m === "thousand" || m === "ہزار") return 1_000;
  if (m === "lac" || m === "lakh" || m === "lacs" || m === "lakhs" || m === "لاکھ") return 100_000;
  if (m === "m" || m === "million") return 1_000_000;
  if (m === "crore" || m === "crores" || m === "کروڑ") return 10_000_000;
  return 1;
}

/**
 * Extracts identifier tokens (like order `#8500ABCD` or `store order number: ORD-9944`)
 * so their embedded digits are never leaked into the allowed price/amount set,
 * while echoing the exact identifier itself in a reply remains permitted.
 */
function contextIdentifierSpans(text: string): Set<string> {
  const ids = new Set<string>();
  for (const m of text.matchAll(/#[A-Za-z0-9_-]{4,}/g)) {
    ids.add(m[0].toLowerCase());
  }
  for (const m of text.matchAll(/store order number:\s*([A-Za-z0-9#_-]+)/gi)) {
    ids.add(m[1].toLowerCase());
  }
  return ids;
}

function stripIdentifiersForNumbers(text: string, ids: Set<string>): string {
  let cleaned = text;
  // Always redact #HEX/alphanumeric order-id tokens so digits inside them don't authorize prices.
  cleaned = cleaned.replace(/#[A-Za-z0-9_-]{4,}/g, (match) =>
    ids.size === 0 || ids.has(match.toLowerCase()) ? " ".repeat(match.length) : match,
  );
  for (const id of ids) {
    if (id.startsWith("#")) continue;
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(id)}(?=$|[^a-z0-9])`, "gi");
    cleaned = cleaned.replace(re, (m) => " ".repeat(m.length));
  }
  return cleaned;
}

function numbersIn(rawText: string): ExtractedNumber[] {
  const text = normalizeLocalizedDigits(rawText);
  const found: ExtractedNumber[] = [];
  // Allow attached currency prefixes (Rs1500, PKR2500, $5) and attached suffixes
  // (1500PKR, 500Rs, 50USD, 5percent, 2k, 2 hazar, 1.5 lakh) while still skipping
  // alphanumeric product/order codes like SKU1234 or XL2.
  const pattern =
    /(?:(?<![A-Za-z0-9])(pkr|rs\.?|rupees?|usd|aed|gbp|eur|\$|€|£|روپے)\s*|(?<![A-Za-z0-9]))(-)?(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d+))?(?:([kKmM])(?![A-Za-z0-9])|\s+(hazaar|hazar|thousand|lakhs|lakh|lacs|lac|crores|crore|million|ہزار|لاکھ|کروڑ)(?![A-Za-z0-9]))?(?:\s*(pkr|rs\.?|rupees?|usd|aed|gbp|eur|percent|\$|€|£|%|روپے|فیصد))?(?![A-Za-z0-9])/gi;
  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0;
    const full = match[0];
    const prefixCurrency = match[1];
    const hasMinus = Boolean(match[2]);
    const digitOffset = prefixCurrency ? full.indexOf(match[2] ?? match[3]) : 0;
    const numStart = idx + Math.max(0, digitOffset);
    // Distinguish a hyphenated range ("2-4 days") from a negative amount ("PKR -500", " -500").
    const prevChar = numStart > 0 ? text[numStart - 1] : "";
    const isRangeHyphen = hasMinus && !prefixCurrency && /[0-9A-Za-z]/.test(prevChar);
    const intPart = match[3].replace(/,/g, "");
    const decPart = match[4] ? `.${match[4]}` : "";
    const mag = match[5] ?? match[6];
    const suffixCurrencyOrPct = match[7];
    const rawNum = Number(`${hasMinus && !isRangeHyphen ? "-" : ""}${intPart}${decPart}`);
    if (!Number.isFinite(rawNum)) continue;
    const multiplier = magnitudeMultiplier(mag);
    const value = rawNum * multiplier;
    if (!Number.isFinite(value)) continue;
    found.push({
      value,
      index: numStart + (isRangeHyphen ? 1 : 0),
      end: idx + full.length,
      hasMagnitude: Boolean(mag),
      hasCommercialAffix: Boolean(prefixCurrency || suffixCurrencyOrPct),
    });
  }
  return found;
}

/**
 * The hallucination firewall: returns one flag per amount in the reply that
 * does not appear anywhere in the grounding context. Small positive counts
 * (e.g. "2 to 4 working days") are ignored unless they carry a currency,
 * percentage, magnitude shorthand/word (e.g. "2k", "2 hazar", "1.5 lakh"),
 * or negative sign; every number of 10 or more (including localized Urdu/Arabic
 * digits and attached currencies like "Rs1500" / "1500PKR") must be context-backed,
 * and order/SKU identifiers in context never leak their embedded digits into
 * the allowed price set.
 */
export function validateGrounding(replyText: string, contextText: string): string[] {
  const contextIds = contextIdentifierSpans(contextText);
  const cleanedContext = stripIdentifiersForNumbers(contextText, contextIds);
  const allowed = new Set(numbersIn(cleanedContext).map((n) => n.value));

  // Allow echoing exact order/reference IDs that appear verbatim in context.
  const cleanedReply = contextIds.size > 0 ? stripIdentifiersForNumbers(replyText, contextIds) : replyText;
  const normalizedReply = normalizeLocalizedDigits(cleanedReply);

  const flags: string[] = [];
  for (const { value, index, end, hasMagnitude, hasCommercialAffix } of numbersIn(normalizedReply)) {
    if (allowed.has(value)) continue;
    const before = normalizedReply.slice(Math.max(0, index - 10), index);
    const after = normalizedReply.slice(end, Math.min(normalizedReply.length, end + 10));
    if (
      value >= 10 ||
      value < 0 ||
      hasMagnitude ||
      hasCommercialAffix ||
      CURRENCY_BEFORE.test(before) ||
      CURRENCY_OR_PCT_AFTER.test(after)
    ) {
      const formatted = Number.isInteger(value) ? String(value) : value.toFixed(2);
      const flag = `ungrounded_amount:${formatted}`;
      if (!flags.includes(flag)) flags.push(flag);
    }
  }
  return flags;
}
