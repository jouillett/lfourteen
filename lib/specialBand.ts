export const SPECIAL_BAND_NAME = "갱년기학교";
export const SPECIAL_BAND_PATH = "/갱년기학교";
export const SPECIAL_BAND_ENCODED = "/%EA%B0%B1%EB%85%84%EA%B8%B0%ED%95%99%EA%B5%90";

export function isSpecialBandString(val: unknown): boolean {
  if (typeof val !== "string" || !val) return false;
  return (
    val.includes("bandwalk") ||
    val.includes(SPECIAL_BAND_NAME) ||
    val.includes("%EA%B0%B1%EB%85%84%EA%B8%B0%ED%95%99%EA%B5%90")
  );
}

export interface BandSpecialTier {
  priceId: number;
  boxes: number;
  regularPrice: number;
  specialPrice: number;
  discountAmount: number;
  discountPercent: number;
}

export const BAND_SPECIAL_TIERS: BandSpecialTier[] = [
  { priceId: 13, boxes: 1, regularPrice: 65000, specialPrice: 50000, discountAmount: 15000, discountPercent: 23 },
  { priceId: 14, boxes: 2, regularPrice: 110000, specialPrice: 95000, discountAmount: 15000, discountPercent: 14 },
  { priceId: 15, boxes: 6, regularPrice: 270000, specialPrice: 250000, discountAmount: 20000, discountPercent: 7 },
  { priceId: 16, boxes: 12, regularPrice: 480000, specialPrice: 470000, discountAmount: 10000, discountPercent: 2 },
];

export function getBandSpecialTierByPriceId(priceId: number | string): BandSpecialTier {
  const numId = Number(priceId);
  return BAND_SPECIAL_TIERS.find((t) => t.priceId === numId) || BAND_SPECIAL_TIERS[0];
}
