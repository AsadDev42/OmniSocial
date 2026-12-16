// Guided checkout state machine (wa-store pattern, original implementation,
// persisted in PostgreSQL/in-memory repositories instead of process memory).
//
//   browsing -> product -> cart_review -> details_name -> details_address
//     -> confirm -> done
//
// The flow is driven by inbound WhatsApp text through the inbox pipeline and
// replies through the WhatsApp adapter. The Cloud API adapter in this
// codebase sends text only, so every prompt is a numbered text menu: the
// customer navigates by typing a number or a short command (ADD, CART,
// CHECKOUT, CONFIRM, CANCEL). Interactive button/list replies, if they ever
// arrive, are normalised to their title text by the webhook parser and drive
// the same machine. Prices and totals in every message are read from the
// local synced catalogue and the persisted cart, never typed by hand.

import { randomUUID } from "node:crypto";
import type { Cart, CheckoutSession, LocalOrder } from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { CheckoutSessionRepository } from "../db/repositories";
import { CartError, cartTotals, type CartService } from "./cart.service";
import type { CatalogService } from "./catalog.service";
import { formatMoney } from "./money";
import { OrdersService } from "./orders.service";
import { KeyedLock } from "../lib/keyed-lock";

/** Sends one outbound text into a conversation (wired to the inbox). */
export type FlowSender = (conversationId: string, body: string) => Promise<void>;

const TRIGGERS: ReadonlySet<string> = new Set([
  "shop",
  "menu",
  "catalog",
  "catalogue",
  "buy",
  "order",
  "start",
  "shopping",
  "show products",
]);

// Customers are mostly Pakistani women, so every prompt is Roman Urdu (Urdu in
// English letters). The commands stay English words (SHOP, ADD, CHECKOUT, ...)
// because that is what the customer types back; "haan" / "ji" also confirm.
const CART_HELP =
  "Order dene ke liye CHECKOUT likhein, mazeed shopping ke liye MORE, kisi item ko hatane ke liye REMOVE 1, ya band karne ke liye CANCEL.";
const CONFIRM_HELP = "Order place karne ke liye CONFIRM likhein, ya band karne ke liye CANCEL.";
const CONFIRM_WORDS: ReadonlySet<string> = new Set([
  "confirm",
  "yes",
  "haan",
  "han",
  "ji",
  "jee",
  "ji haan",
  "ji han",
  "jee haan",
  "theek hai",
]);

export class CheckoutFlowService {
  /** Runs after the customer has been told their order was placed (Automatic mode confirms here). */
  private onOrderPlaced?: (order: LocalOrder) => Promise<void>;
  private readonly locks = new KeyedLock();

  setOnOrderPlaced(hook: (order: LocalOrder) => Promise<void>): void {
    this.onOrderPlaced = hook;
  }

  constructor(
    private readonly sessions: CheckoutSessionRepository,
    private readonly catalog: CatalogService,
    private readonly carts: CartService,
    private readonly orders: OrdersService,
    private readonly config: AppConfig,
    private readonly send: FlowSender,
  ) {}

  /**
   * Handles one inbound text message. Returns true when the flow consumed
   * the message (and replied); false leaves the message for the owner or
   * the AI assistant.
   */
  async handleMessage(conversationId: string, waId: string, rawBody: string): Promise<boolean> {
    return this.locks.run(conversationId, () => this.handleMessageLocked(conversationId, waId, rawBody));
  }

  private async handleMessageLocked(conversationId: string, waId: string, rawBody: string): Promise<boolean> {
    const input = rawBody.trim();
    if (!input) return false;
    const lower = input.toLowerCase();

    const existing = await this.sessions.findByConversation(conversationId);
    const session = existing && existing.state !== "done" ? existing : null;

    if (!session) {
      if (!TRIGGERS.has(lower)) return false;
      return this.startSession(conversationId, waId, existing?.id);
    }

    if (lower === "cancel" || lower === "stop") {
      session.state = "done";
      session.selectedProductId = undefined;
      await this.save(session);
      await this.send(
        conversationId,
        "Koi baat nahi, humne shopping band kar di hai. Aap ka cart save hai, jab dobara order karna ho to SHOP likh dein.",
      );
      return true;
    }

    switch (session.state) {
      case "browsing":
        return this.handleBrowsing(session, input, lower);
      case "product":
        return this.handleProduct(session, input, lower);
      case "cart_review":
        return this.handleCartReview(session, lower);
      case "details_name":
        return this.handleDetailsName(session, input);
      case "details_address":
        return this.handleDetailsAddress(session, input);
      case "confirm":
        return this.handleConfirm(session, lower);
      default:
        return false;
    }
  }

  // ---- state handlers -------------------------------------------------------

  private async startSession(conversationId: string, waId: string, reuseId?: string): Promise<boolean> {
    const offered = await this.offeredProducts();
    if (offered.length === 0) {
      await this.send(
        conversationId,
        `${this.config.store.name} mein khush aamdeed. Hamara catalogue abhi load nahi hua, thori dair baad dobara koshish karein.`,
      );
      return true;
    }
    const now = new Date().toISOString();
    const session: CheckoutSession = {
      id: reuseId ?? randomUUID(),
      conversationId,
      waId,
      state: "browsing",
      listingIds: offered.map((p) => p.id),
      createdAt: now,
      updatedAt: now,
    };
    await this.save(session);
    await this.send(conversationId, this.listingMessage(offered, true));
    return true;
  }

  private async handleBrowsing(session: CheckoutSession, input: string, lower: string): Promise<boolean> {
    if (lower === "cart" || lower === "checkout") {
      const cart = await this.carts.getOrCreate(session.conversationId, session.waId);
      if (cart.items.length === 0) {
        await this.send(session.conversationId, "Aap ka cart khali hai. Pehle kisi product ka number bhejein.");
        return true;
      }
      session.state = "cart_review";
      await this.save(session);
      await this.send(session.conversationId, this.cartReviewMessage(cart));
      return true;
    }
    const pick = parseIndex(input, session.listingIds.length);
    if (pick === null) {
      await this.send(
        session.conversationId,
        "Product dekhne ke liye uska number bhejein, ya apna cart dekhne ke liye CART likhein.",
      );
      return true;
    }
    const product = await this.catalog.get(session.listingIds[pick]);
    if (!product || !product.active || !product.inStock) {
      const offered = await this.offeredProducts();
      session.listingIds = offered.map((p) => p.id);
      await this.save(session);
      await this.send(
        session.conversationId,
        `Yeh product abhi available nahi hai. Yeh hamara maujooda catalogue hai:\n\n${this.listingMessage(offered, false)}`,
      );
      return true;
    }
    session.selectedProductId = product.id;
    session.state = "product";
    if (product.variants.length > 1) {
      session.productStep = "variant";
      session.selectedVariantSku = undefined;
    } else {
      session.productStep = "quantity";
      session.selectedVariantSku = product.variants[0]?.sku;
    }
    await this.save(session);
    await this.send(session.conversationId, await this.productMessage(session));
    return true;
  }

  private async handleProduct(session: CheckoutSession, input: string, lower: string): Promise<boolean> {
    const product = session.selectedProductId ? await this.catalog.get(session.selectedProductId) : null;
    if (!product) {
      session.state = "browsing";
      session.selectedProductId = undefined;
      await this.save(session);
      const offered = await this.offeredProducts();
      session.listingIds = offered.map((p) => p.id);
      await this.save(session);
      await this.send(session.conversationId, this.listingMessage(offered, false));
      return true;
    }

    if (lower === "back" || lower === "more") {
      session.state = "browsing";
      session.selectedProductId = undefined;
      await this.save(session);
      const offered = await this.offeredProducts();
      session.listingIds = offered.map((p) => p.id);
      await this.save(session);
      await this.send(session.conversationId, this.listingMessage(offered, false));
      return true;
    }

    if (session.productStep === "variant") {
      const pick = parseIndex(input, product.variants.length);
      if (pick === null) {
        await this.send(session.conversationId, "Barah-e-meherbani apni pasand ke option ka number bhejein.");
        return true;
      }
      const variant = product.variants[pick];
      if (!variant.inStock) {
        await this.send(
          session.conversationId,
          `${product.name} ka ${variant.label} option stock mein nahi hai. Koi aur option number bhejein.`,
        );
        return true;
      }
      session.selectedVariantSku = variant.sku;
      session.productStep = "quantity";
      await this.save(session);
      await this.send(
        session.conversationId,
        `${product.name} ka ${variant.label} option ${formatMoney(variant.price, product.currency)} mein select ho gaya. 1 cart mein daalne ke liye ADD likhein, ya 3 ke liye ADD 3. Catalogue ke liye BACK likhein.`,
      );
      return true;
    }

    // productStep === "quantity"
    const add = /^add(?:\s+(\d+))?$/.exec(lower);
    if (!add) {
      await this.send(
        session.conversationId,
        "Is product ko cart mein daalne ke liye ADD likhein (3 ke liye ADD 3), ya catalogue ke liye BACK likhein.",
      );
      return true;
    }
    const quantity = add[1] ? Number(add[1]) : 1;
    try {
      const cart = await this.carts.addItem(
        session.conversationId,
        session.waId,
        product.id,
        session.selectedVariantSku,
        quantity,
      );
      session.state = "cart_review";
      await this.save(session);
      await this.send(
        session.conversationId,
        `Aap ke cart mein add ho gaya.\n\n${this.cartReviewMessage(cart)}`,
      );
    } catch (err) {
      if (err instanceof CartError) {
        await this.send(session.conversationId, err.message);
        return true;
      }
      throw err;
    }
    return true;
  }

  private async handleCartReview(session: CheckoutSession, lower: string): Promise<boolean> {
    const cart = await this.carts.getOrCreate(session.conversationId, session.waId);

    if (lower === "checkout") {
      if (cart.items.length === 0) {
        await this.send(session.conversationId, "Aap ka cart khali hai, abhi checkout ke liye kuch nahi hai.");
        return true;
      }
      session.state = "details_name";
      await this.save(session);
      await this.send(session.conversationId, "Bohat achha. Delivery ke liye apna poora naam bhejein.");
      return true;
    }
    if (lower === "more" || lower === "back" || lower === "shop") {
      session.state = "browsing";
      await this.save(session);
      const offered = await this.offeredProducts();
      session.listingIds = offered.map((p) => p.id);
      await this.save(session);
      await this.send(session.conversationId, this.listingMessage(offered, false));
      return true;
    }
    if (lower === "clear") {
      await this.carts.clear(session.conversationId, session.waId);
      session.state = "browsing";
      await this.save(session);
      const offered = await this.offeredProducts();
      session.listingIds = offered.map((p) => p.id);
      await this.save(session);
      await this.send(
        session.conversationId,
        `Aap ka cart ab khali hai.\n\n${this.listingMessage(offered, false)}`,
      );
      return true;
    }
    const remove = /^remove\s+(\d+)$/.exec(lower);
    if (remove) {
      try {
        const updated = await this.carts.removeItem(session.conversationId, session.waId, Number(remove[1]));
        if (updated.items.length === 0) {
          session.state = "browsing";
          await this.save(session);
          const offered = await this.offeredProducts();
          session.listingIds = offered.map((p) => p.id);
          await this.save(session);
          await this.send(
            session.conversationId,
            `Hata diya. Aap ka cart ab khali hai.\n\n${this.listingMessage(offered, false)}`,
          );
        } else {
          await this.send(session.conversationId, `Hata diya.\n\n${this.cartReviewMessage(updated)}`);
        }
      } catch (err) {
        if (err instanceof CartError) {
          await this.send(session.conversationId, err.message);
          return true;
        }
        throw err;
      }
      return true;
    }
    await this.send(
      session.conversationId,
      CART_HELP,
    );
    return true;
  }

  private async handleDetailsName(session: CheckoutSession, input: string): Promise<boolean> {
    if (input.trim().length < 2) {
      await this.send(session.conversationId, "Delivery ke liye apna poora naam bhejein.");
      return true;
    }
    session.customerName = input.trim();
    session.state = "details_address";
    await this.save(session);
    await this.send(
      session.conversationId,
      `Shukriya ${session.customerName}. Ab apna poora delivery address bhejein (ghar, gali, area, shehar).`,
    );
    return true;
  }

  private async handleDetailsAddress(session: CheckoutSession, input: string): Promise<boolean> {
    if (input.trim().length < 8) {
      await this.send(
        session.conversationId,
        "Yeh address bohat chhota lag raha hai. Barah-e-meherbani poora delivery address bhejein (ghar, gali, area, shehar).",
      );
      return true;
    }
    session.deliveryAddress = input.trim();
    session.state = "confirm";
    await this.save(session);
    const cart = await this.carts.getOrCreate(session.conversationId, session.waId);
    await this.send(session.conversationId, this.confirmMessage(session, cart));
    return true;
  }

  private async handleConfirm(session: CheckoutSession, lower: string): Promise<boolean> {
    if (!CONFIRM_WORDS.has(lower)) {
      await this.send(session.conversationId, CONFIRM_HELP);
      return true;
    }
    const cart = await this.carts.getOrCreate(session.conversationId, session.waId);
    if (cart.items.length === 0) {
      session.state = "browsing";
      await this.save(session);
      await this.send(session.conversationId, "Aap ka cart khali hai, is liye order place nahi ho saka. Dobara shuru karne ke liye SHOP likhein.");
      return true;
    }
    let order;
    try {
      order = await this.orders.createOrder({
        waId: session.waId,
        conversationId: session.conversationId,
        customerName: session.customerName ?? "Customer",
        deliveryAddress: session.deliveryAddress,
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
        source: "whatsapp-flow",
      });
    } catch (err) {
      session.state = "browsing";
      await this.save(session);
      const reason = err instanceof Error && err.message ? err.message : "An item in your cart is currently unavailable.";
      await this.send(
        session.conversationId,
        `Order abhi place nahi ho saka: ${reason} Dobara catalogue dekhne ke liye SHOP likhein.`,
      );
      return true;
    }
    await this.carts.clear(session.conversationId, session.waId);
    session.state = "done";
    await this.save(session);
    await this.send(
      session.conversationId,
      `Aap ka order place ho gaya hai. Order reference: #${order.id.slice(0, 8).toUpperCase()}.\nTotal: ${formatMoney(order.total, order.currency)} (delivery ${order.deliveryFee === 0 ? "FREE" : formatMoney(order.deliveryFee, order.currency)} shamil).\nHum jald aap ka order confirm karenge. ${this.config.store.name} se shopping karne ka shukriya.`,
    );
    try {
      await this.onOrderPlaced?.(order);
    } catch {
      // Whatever happens after the order is placed must never break the customer's chat.
    }
    return true;
  }

  // ---- message builders -----------------------------------------------------

  private async offeredProducts() {
    const all = await this.catalog.list({ activeOnly: true });
    return all.filter((p) => p.inStock);
  }

  private listingMessage(products: Array<{ name: string; price: number; currency: string; variants: unknown[] }>, welcome: boolean): string {
    const lines = products.map((p, i) => {
      const note = p.variants.length > 0 ? " (options maujood hain)" : "";
      return `${i + 1}. ${p.name} — ${formatMoney(p.price, p.currency)}${note}`;
    });
    const head = welcome
      ? `${this.config.store.name} mein khush aamdeed! Yeh hamara catalogue hai:`
      : "Yeh hamara catalogue hai:";
    return `${head}\n\n${lines.join("\n")}\n\nProduct dekhne ke liye uska number bhejein, ya apna cart dekhne ke liye CART likhein. Kisi bhi waqt band karne ke liye CANCEL likhein.`;
  }

  private async productMessage(session: CheckoutSession): Promise<string> {
    const product = session.selectedProductId ? await this.catalog.get(session.selectedProductId) : null;
    if (!product) return "Yeh product abhi available nahi hai.";
    const parts = [
      product.name,
      product.description,
      product.variants.length > 1
        ? `${formatMoney(product.price, product.currency)} se shuru`
        : `Qeemat: ${formatMoney(product.price, product.currency)}`,
    ];
    if (session.productStep === "variant") {
      const options = product.variants.map(
        (v, i) => `${i + 1}. ${v.label} — ${formatMoney(v.price, product.currency)}${v.inStock ? "" : " (stock mein nahi)"}`,
      );
      parts.push(`Options:\n${options.join("\n")}`);
      parts.push("Option ka number bhejein, ya catalogue ke liye BACK likhein.");
    } else {
      const variant = product.variants.find((v) => v.sku === session.selectedVariantSku);
      if (variant) parts.push(`Option: ${variant.label} — ${formatMoney(variant.price, product.currency)}`);
      parts.push("1 cart mein daalne ke liye ADD likhein (ya 3 ke liye ADD 3). Catalogue ke liye BACK likhein.");
    }
    return parts.join("\n");
  }

  private cartReviewMessage(cart: Cart): string {
    const totals = cartTotals(cart);
    const fee = this.orders.deliveryFeeFor(totals.subtotal);
    const lines = cart.items.map(
      (item, i) =>
        `${i + 1}. ${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ""} x${item.quantity} — ${formatMoney(item.unitPrice * item.quantity, cart.currency)}`,
    );
    return [
      "Aap ka cart:",
      ...lines,
      `Subtotal: ${formatMoney(totals.subtotal, cart.currency)}`,
      fee === 0
        ? "Delivery: FREE"
        : `Delivery: ${formatMoney(fee, cart.currency)} (${formatMoney(this.config.store.freeDeliveryAbove, cart.currency)} se ooper FREE)`,
      `Total: ${formatMoney(totals.subtotal + fee, cart.currency)}`,
      "",
      CART_HELP,
    ].join("\n");
  }

  private confirmMessage(session: CheckoutSession, cart: Cart): string {
    const totals = cartTotals(cart);
    const fee = this.orders.deliveryFeeFor(totals.subtotal);
    const lines = cart.items.map(
      (item, i) =>
        `${i + 1}. ${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ""} x${item.quantity} — ${formatMoney(item.unitPrice * item.quantity, cart.currency)}`,
    );
    return [
      "Barah-e-meherbani apna order confirm karein:",
      `Name: ${session.customerName ?? ""}`,
      `Address: ${session.deliveryAddress ?? ""}`,
      "",
      ...lines,
      `Subtotal: ${formatMoney(totals.subtotal, cart.currency)}`,
      `Delivery: ${fee === 0 ? "FREE" : formatMoney(fee, cart.currency)}`,
      `Total: ${formatMoney(totals.subtotal + fee, cart.currency)}`,
      "",
      CONFIRM_HELP,
    ].join("\n");
  }

  private async save(session: CheckoutSession): Promise<void> {
    session.updatedAt = new Date().toISOString();
    await this.sessions.save(session);
  }
}

/** Parses a 1-based menu pick; null when the input is not a valid pick. */
function parseIndex(input: string, count: number): number | null {
  if (!/^\d+$/.test(input.trim())) return null;
  const n = Number(input.trim());
  return n >= 1 && n <= count ? n - 1 : null;
}
