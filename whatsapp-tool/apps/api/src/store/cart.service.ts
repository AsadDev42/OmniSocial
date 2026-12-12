// Cart service: one persisted cart per conversation. Prices and names are
// snapshotted from the local synced catalogue at add time; the cart never
// accepts a price from anywhere else. Orders re-resolve prices from the
// catalogue again at creation time (orders.service.ts).

import { randomUUID } from "node:crypto";
import type { Cart, CartItem, CatalogProduct } from "@wat/shared";
import type { CartRepository, ProductRepository } from "../db/repositories";
import { roundMoney } from "./money";

export class CartError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface CartTotals {
  subtotal: number;
  itemCount: number;
  currency: string;
}

export function cartTotals(cart: Cart): CartTotals {
  const subtotal = roundMoney(cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  return {
    subtotal,
    itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0),
    currency: cart.currency,
  };
}

export class CartService {
  constructor(
    private readonly carts: CartRepository,
    private readonly products: ProductRepository,
  ) {}

  async getOrCreate(conversationId: string, waId: string): Promise<Cart> {
    const existing = await this.carts.findByConversation(conversationId);
    if (existing) return existing;
    const now = new Date().toISOString();
    return this.carts.save({
      id: randomUUID(),
      conversationId,
      waId,
      items: [],
      currency: "",
      createdAt: now,
      updatedAt: now,
    });
  }

  async get(conversationId: string): Promise<Cart | null> {
    return this.carts.findByConversation(conversationId);
  }

  /**
   * Adds quantity of a product (optionally one variant) to the cart.
   * The product must exist in the synced catalogue, be active and in stock;
   * the variant, when the product has any, must be chosen and in stock.
   */
  async addItem(
    conversationId: string,
    waId: string,
    productId: string,
    variantSku: string | undefined,
    quantity: number,
  ): Promise<Cart> {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new CartError("bad_quantity", "Quantity must be a whole number of at least 1");
    }
    const product = await this.products.findById(productId);
    if (!product || !product.active) {
      throw new CartError("product_unavailable", "That product is not available");
    }
    const item = buildCartItem(product, variantSku, quantity);
    const cart = await this.getOrCreate(conversationId, waId);
    const existing = cart.items.find(
      (i) => i.productId === item.productId && i.variantSku === item.variantSku,
    );
    if (existing) {
      existing.quantity += quantity;
      existing.unitPrice = item.unitPrice; // refresh to current catalogue price
      existing.name = item.name;
      existing.variantLabel = item.variantLabel;
    } else {
      cart.items.push(item);
    }
    cart.currency = product.currency;
    cart.updatedAt = new Date().toISOString();
    return this.carts.save(cart);
  }

  /** Removes the 1-based line as shown to the customer. */
  async removeItem(conversationId: string, waId: string, lineNumber: number): Promise<Cart> {
    const cart = await this.getOrCreate(conversationId, waId);
    if (lineNumber < 1 || lineNumber > cart.items.length) {
      throw new CartError("bad_line", "That cart line does not exist");
    }
    cart.items.splice(lineNumber - 1, 1);
    if (cart.items.length === 0) cart.currency = "";
    cart.updatedAt = new Date().toISOString();
    return this.carts.save(cart);
  }

  /** Sets the quantity of the 1-based line; 0 removes the line. */
  async setQuantity(
    conversationId: string,
    waId: string,
    lineNumber: number,
    quantity: number,
  ): Promise<Cart> {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new CartError("bad_quantity", "Quantity must be a whole number of 0 or more");
    }
    if (quantity === 0) return this.removeItem(conversationId, waId, lineNumber);
    const cart = await this.getOrCreate(conversationId, waId);
    if (lineNumber < 1 || lineNumber > cart.items.length) {
      throw new CartError("bad_line", "That cart line does not exist");
    }
    cart.items[lineNumber - 1].quantity = quantity;
    cart.updatedAt = new Date().toISOString();
    return this.carts.save(cart);
  }

  async clear(conversationId: string, waId: string): Promise<Cart> {
    const cart = await this.getOrCreate(conversationId, waId);
    cart.items = [];
    cart.currency = "";
    cart.updatedAt = new Date().toISOString();
    return this.carts.save(cart);
  }
}

function buildCartItem(product: CatalogProduct, variantSku: string | undefined, quantity: number): CartItem {
  if (!product.inStock) {
    throw new CartError("out_of_stock", `${product.name} is out of stock`);
  }
  if (product.variants.length > 0) {
    const variant = product.variants.find((v) => v.sku === variantSku);
    if (!variant) {
      throw new CartError("variant_required", `Please choose an option for ${product.name}`);
    }
    if (!variant.inStock) {
      throw new CartError("out_of_stock", `${product.name} (${variant.label}) is out of stock`);
    }
    return {
      productId: product.id,
      variantSku: variant.sku,
      name: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      quantity,
    };
  }
  return { productId: product.id, name: product.name, unitPrice: product.price, quantity };
}
