import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"


export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Computes effective offer percentage, display M.R.P, and rupee savings for a product.
 * Falls back to a default 10% offer anchored to sellingPrice when no discount is configured.
 */
export function getProductOfferDetails(product) {
  const sellingPrice = Number(product?.sellingPrice) || 0;
  const rawMrp = Number(product?.mrpPrice) || 0;
  const offerPercent =
    product?.offerPercent != null && product.offerPercent > 0
      ? Number(product.offerPercent)
      : rawMrp > sellingPrice && sellingPrice > 0
        ? Math.round(((rawMrp - sellingPrice) / rawMrp) * 100)
        : sellingPrice > 0
          ? 10
          : 0;
  const hasDiscount = offerPercent > 0;
  const displayMrp =
    rawMrp > sellingPrice
      ? rawMrp
      : hasDiscount && sellingPrice > 0
        ? Math.round(sellingPrice / (1 - offerPercent / 100))
        : 0;
  const savings = displayMrp > sellingPrice ? displayMrp - sellingPrice : 0;

  return { sellingPrice, offerPercent, hasDiscount, displayMrp, savings };
}
