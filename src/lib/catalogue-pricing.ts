import type { Product } from "@/data/products";

export function productLineTotalGBP(
  { priceGBP, multibuy }: Pick<Product, "priceGBP" | "multibuy">,
  quantity: number,
) {
  if (!multibuy || !Number.isSafeInteger(quantity) || quantity < multibuy.quantity) {
    return Math.round(priceGBP * 100) * quantity / 100;
  }

  const bundles = Math.floor(quantity / multibuy.quantity);
  const singles = quantity % multibuy.quantity;
  return (bundles * Math.round(multibuy.priceGBP * 100) +
    singles * Math.round(priceGBP * 100)) / 100;
}

export function multibuyLabel({ quantity, priceGBP }: NonNullable<Product["multibuy"]>) {
  return `${quantity} for ${new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 0,
  }).format(priceGBP)}`;
}

export function orderLineTotalGBP(item: { priceGBP: number; qty: number; lineTotalGBP?: number }) {
  return item.lineTotalGBP ?? Math.round(item.priceGBP * 100 * item.qty) / 100;
}
