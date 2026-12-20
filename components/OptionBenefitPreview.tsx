"use client";

import React from "react";
import { getPromoTierByPriceId } from "@/lib/rewardTiers";

import type { PromoRewardType } from "./PromoBenefitPopup";

interface OptionBenefitPreviewProps {
  selectedPriceId: string | number;
  firstPurchaseEligible: boolean | null;
  rewardType?: PromoRewardType;
}

export default function OptionBenefitPreview({
  selectedPriceId,
  firstPurchaseEligible,
  rewardType,
}: OptionBenefitPreviewProps) {
  const tier = getPromoTierByPriceId(selectedPriceId);
  const regular1Pct = Math.round(tier.regularPrice * 0.01);
  const isVip = rewardType === "vip_thank_you";

  return (
    <div className="rounded-lg border border-[#DDD1BF] bg-[#FAF5EC] px-3 py-2 flex flex-col gap-1 text-[12px] leading-snug">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#504530] whitespace-nowrap">
          {isVip
            ? "👑 우수고객감사 포인트"
            : firstPurchaseEligible === false
            ? "✨ 재구매 적립 (1%)"
            : "🎁 첫 구매 포인트 선물"}
        </span>
        <span className="font-bold text-[#8A4B08] whitespace-nowrap">
          {isVip || firstPurchaseEligible !== false
            ? `+${tier.giftPoint.toLocaleString()}P`
            : `+${regular1Pct.toLocaleString()}P`}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#504530] whitespace-nowrap">🔄 정기구매 매회 할인</span>
        <span className="font-bold text-[#504530] whitespace-nowrap">
          +{tier.giftPoint.toLocaleString()}P ({tier.effectivePrice.toLocaleString()}원)
        </span>
      </div>
      <div className="text-[11px] text-[#6D6354] whitespace-nowrap truncate">
        {isVip
          ? "감사 특별 혜택 · 배송완료 시 적립·현금처럼 사용"
          : firstPurchaseEligible === false
          ? "정기구매 시 매 회차 포인트 자동 할인"
          : "배송완료 시 적립·2회차부터 현금처럼 사용 (1% 적립)"}
      </div>
    </div>
  );
}
