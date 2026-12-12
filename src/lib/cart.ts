"use client";

import { productLineTotalGBP } from "@/lib/catalogue-pricing";
import { resolveRetaVialId } from "@/lib/reta-vials";

import { Product } from "@/data/products";

export type CartItem = { productId: string; qty: number };
export type CartEventDetail = { productId?: string; qty?: number; added?: boolean };

const KEY = "pp_cart_v1";

function dispatchCartEvent(detail?: CartEventDetail) {
  window.dispatchEvent(new CustomEvent("pp-cart", { detail }));
}

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items = new Map<string, CartItem>();
    for (const entry of parsed) {
      if (!entry || typeof entry.productId !== "string" ||
          !Number.isSafeInteger(entry.qty) || entry.qty < 1) continue;
      const productId = resolveRetaVialId(entry.productId);
      const qty = Math.min(99, (items.get(productId)?.qty ?? 0) + entry.qty);
      items.set(productId, { productId, qty });
    }
    return [...items.values()];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(items));
}

export function addToCart(productId: string, qty = 1) {
  const cart = readCart();
  const idx = cart.findIndex((i) => i.productId === productId);
  if (idx >= 0) cart[idx] = { ...cart[idx], qty: Math.min(99, cart[idx].qty + qty) };
  else cart.push({ productId, qty });
  writeCart(cart);
  dispatchCartEvent({ productId, qty, added: true });
}

export function setQty(productId: string, qty: number) {
  const cart = readCart();
  const next = cart.map((i) => (i.productId === productId ? { ...i, qty } : i)).filter((i) => i.qty > 0);
  writeCart(next);
  dispatchCartEvent({ productId, qty });
}

export function clearCart() {
  writeCart([]);
  dispatchCartEvent();
}

export function cartCount(items: CartItem[]) {
  return items.reduce((a, b) => a + b.qty, 0);
}

export function cartTotalGBP(items: CartItem[], products: Product[]) {
  const map = new Map(products.map((p) => [p.id, p]));
  return items.reduce((sum, item) => {
    const product = map.get(item.productId);
    return sum + (product ? productLineTotalGBP(product, item.qty) : 0);
  }, 0);
}

export function formatGBP(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
}
