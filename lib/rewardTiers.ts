export interface PromoTier {
  priceId: number;
  boxes: number;
  regularPrice: number;
  giftPoint: number;
  effectivePrice: number;
}

export const PROMO_TIERS: PromoTier[] = [
  { priceId: 1, boxes: 1, regularPrice: 65000, giftPoint: 5000, effectivePrice: 60000 },
  { priceId: 2, boxes: 2, regularPrice: 110000, giftPoint: 10000, effectivePrice: 100000 },
  { priceId: 3, boxes: 6, regularPrice: 270000, giftPoint: 20000, effectivePrice: 250000 },
  { priceId: 4, boxes: 12, regularPrice: 480000, giftPoint: 30000, effectivePrice: 450000 },
];

export const FIRST_PURCHASE_GIFT_BY_PRICE_ID: Record<number, number> = {
  1: 5000,
  2: 10000,
  3: 20000,
  4: 30000,
  9: 5000,
  10: 10000,
  11: 20000,
  12: 30000,
};

export function getPromoTierByPriceId(priceId: number | string): PromoTier {
  const numId = Number(priceId);
  return PROMO_TIERS.find((t) => t.priceId === numId) || PROMO_TIERS[0];
}

export function calculateFirstPurchaseRewardPoints(
  items: Array<{ price_id?: number; priceId?: number; priced_id?: number; quantity?: number; order_quantity?: number }>,
  paidAmount: number
): number {
  let totalGift = 0;
  let matchedPromoItem = false;

  for (const item of items) {
    const pid = Number(item.price_id ?? item.priceId ?? item.priced_id ?? 0);
    const qty = Math.max(1, Number(item.quantity ?? item.order_quantity ?? 1) || 1);
    const perUnitGift = FIRST_PURCHASE_GIFT_BY_PRICE_ID[pid];
    if (perUnitGift && perUnitGift > 0) {
      totalGift += perUnitGift * qty;
      matchedPromoItem = true;
    }
  }

  if (matchedPromoItem && totalGift > 0) {
    return totalGift;
  }

  return Math.round(Math.max(0, Number(paidAmount) || 0) * 0.01);
}
