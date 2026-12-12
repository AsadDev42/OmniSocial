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
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

function scoreTokens(questionTokens: Set<string>, haystack: string): number {
  const hayTokens = new Set(tokenize(haystack));
  let score = 0;
  for (const token of questionTokens) {
    if (hayTokens.has(token)) score += 1;
  }
  return score;
}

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
  if (products.length === 0 && /\b(price|cost|how much|available|stock|buy)\b/.test(questionLower)) {
    // A generic price/availability question with no named product: ground
    // the answer on the in-stock catalogue rather than nothing.
    products = input.products.filter((p) => p.active && p.inStock).slice(0, 4);
  }

  const knowledge = input.knowledge
    .filter((k) => k.active)
    .map((entry) => ({
      entry,
      score:
        scoreTokens(questionTokens, [entry.title, entry.content, ...entry.tags].join(" ")) +
        (entry.tags.some((t) => questionLower.includes(t.toLowerCase())) ? 3 : 0),
    }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.entry);

  const orders = input.orders.slice(0, 3);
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

function numbersIn(text: string): Array<{ value: number; index: number }> {
  const found: Array<{ value: number; index: number }> = [];
  for (const match of text.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const value = Number(match[0].replace(/,/g, ""));
    if (Number.isFinite(value)) found.push({ value, index: match.index ?? 0 });
  }
  return found;
}

const CURRENCY_NEAR = /(pkr|rs\.?|usd|aed|\$|€|£)\s*$/i;

/**
 * The hallucination firewall: returns one flag per amount in the reply that
 * does not appear anywhere in the grounding context. Small numbers (sizes
 * excluded, counts, single digits) are ignored unless they carry a currency
 * marker; every number of 10 or more must be context-backed.
 */
export function validateGrounding(replyText: string, contextText: string): string[] {
  const allowed = new Set(numbersIn(contextText).map((n) => n.value));
  const flags: string[] = [];
  for (const { value, index } of numbersIn(replyText)) {
    if (allowed.has(value)) continue;
    const before = replyText.slice(Math.max(0, index - 6), index);
    if (value >= 10 || CURRENCY_NEAR.test(before)) {
      const flag = `ungrounded_amount:${Number.isInteger(value) ? String(value) : value.toFixed(2)}`;
      if (!flags.includes(flag)) flags.push(flag);
    }
  }
  return flags;
}
