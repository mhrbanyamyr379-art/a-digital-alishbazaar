/** A listing is discounted only when its previous price is strictly above the selling price. */
export function getDiscount(price: number, originalPrice: number | null | undefined) {
  if (originalPrice == null || !(originalPrice > 0) || !(price > 0) || originalPrice <= price) return null;
  return {
    original: originalPrice,
    percent: Math.round(((originalPrice - price) / originalPrice) * 100),
    saved: originalPrice - price,
  };
}
