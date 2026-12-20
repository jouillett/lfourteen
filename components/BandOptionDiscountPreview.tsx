"use client";

import React from "react";
import { getBandSpecialTierByPriceId, SPECIAL_BAND_NAME } from "@/lib/specialBand";

interface BandOptionDiscountPreviewProps {
  selectedPriceId: string | number;
}

export default function BandOptionDiscountPreview({
  selectedPriceId,
}: BandOptionDiscountPreviewProps) {
  const tier = getBandSpecialTierByPriceId(selectedPriceId);

  return (
    <div className="rounded-lg border border-[#C6C7B3] bg-[#F5F6EE] px-3 py-2 flex flex-col gap-1 text-[12px] leading-snug">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#464837] whitespace-nowrap">🌿 {SPECIAL_BAND_NAME} 1회 특가</span>
        <span className="inline-flex items-center rounded-full bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
          {tier.discountPercent}% OFF
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="text-[#6E6A60] whitespace-nowrap">
          정가 <span className="line-through">{tier.regularPrice.toLocaleString()}원</span>
        </span>
        <span className="font-bold text-[#B91C1C] whitespace-nowrap">
          -{tier.discountAmount.toLocaleString()}원 즉시 할인
        </span>
      </div>
    </div>
  );
}
