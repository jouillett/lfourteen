"use client";

import React from "react";
import { PROMO_TIERS } from "@/lib/rewardTiers";

import type { PromoRewardType } from "./PromoBenefitPopup";

interface OfficialBenefitBannerProps {
  onSubscribeClick?: () => void;
  rewardType?: PromoRewardType;
  purchaseCount?: number;
}

export default function OfficialBenefitBanner({
  onSubscribeClick,
  rewardType,
  purchaseCount = 0,
}: OfficialBenefitBannerProps) {
  const isVip = rewardType === "vip_thank_you";
  return (
    <div className="w-full rounded-2xl border border-[#D8CBB8] bg-gradient-to-br from-[#FDF9F3] via-[#FAF3E8] to-[#F3E9D8] p-5 md:p-6 shadow-sm mb-6">
      <div className="flex flex-col gap-1.5 mb-4">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#504530] px-3 py-1 text-[11px] font-bold tracking-wide text-white">
          {isVip
            ? `👑 누적 ${purchaseCount || 10}회 구매 달성 · 우수고객감사 특별 혜택`
            : "공식몰(L14) 단독 혜택 · 쿠팡/네이버 미제공"}
        </span>
        <h2 className="text-[19px] md:text-[22px] font-bold text-[#1D1B18] leading-snug">
          가격은 동일하게, 돌려받는 포인트로 <span className="text-[#7A542E]">최대 30,000P 더 싸게</span> 구매하세요
        </h2>
        <p className="text-[13px] md:text-[14px] text-[#4B463D]">
          {isVip
            ? "10회 단위 구매를 달성하신 우수고객님께 감사 포인트 선물을 드리며, 정기구매를 선택하시면 회차마다 변함없이 할인 포인트를 적립해 드립니다."
            : "첫 구매 시 파격 포인트 선물을 드리고, 정기구매를 선택하시면 회차마다 변함없이 할인 포인트를 적립해 드립니다."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl bg-white/90 border border-[#E5D9C7] p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-[#1D1B18]">
              {isVip ? "👑 1. 우수고객감사 특별 포인트" : "🎁 1. 첫 구매 한정 포인트 선물"}
            </span>
            <span className="text-[11px] font-bold text-[#8A4B08] bg-[#FEF3C7] px-2 py-0.5 rounded-full">최대 30,000P</span>
          </div>
          <p className="text-[12px] md:text-[13px] text-[#4B463D] leading-relaxed">
            {isVip ? (
              <>
                누적 {purchaseCount || 10}회 구매 감사 고객님께{" "}
                <strong className="text-[#1D1B18]">5,000P ~ 30,000P</strong>를 적립해 드립니다(배송완료 시 지급). 적립된 포인트는{" "}
                <strong className="text-[#1D1B18]">다음 구매부터 바로 사용</strong> 가능합니다.
              </>
            ) : (
              <>
                신규 가입 시 바로 쓰는 <strong className="text-[#1D1B18]">웰컴 3,000P</strong>를 드리고, 첫 구매 배송완료 시{" "}
                <strong className="text-[#1D1B18]">5,000P ~ 30,000P</strong>를 추가 적립해 드립니다. 적립된 포인트는{" "}
                <strong className="text-[#1D1B18]">두 번째 구매부터 바로 사용</strong> 가능하며, 2회차 일반 구매부터는 결제액의 1%가 적립됩니다.
              </>
            )}
          </p>
        </div>

        <div className="rounded-xl bg-white/90 border border-[#E5D9C7] p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-[#1D1B18]">🔄 2. 정기구매 시 매회 상시 할인</span>
            <span className="text-[11px] font-bold text-[#504530] bg-[#EFE6D8] px-2 py-0.5 rounded-full">항상 자동 적용</span>
          </div>
          <p className="text-[12px] md:text-[13px] text-[#4B463D] leading-relaxed">
            정기구매를 신청하시면 매 회차마다 <strong className="text-[#1D1B18]">5,000P ~ 30,000P</strong>가 계속 적립되어 다음 정기 결제 금액에서 <strong className="text-[#1D1B18]">자동 차감</strong>됩니다.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E5D9C7] bg-white">
        <table className="w-full text-left text-[12px] md:text-[13px] whitespace-nowrap">
          <thead className="bg-[#F6EFE4] text-[#4B463D] border-b border-[#E5D9C7]">
            <tr>
              <th className="px-3.5 py-2.5 font-bold">수량 옵션</th>
              <th className="px-3.5 py-2.5 font-bold">정가 (타몰 동일)</th>
              <th className="px-3.5 py-2.5 font-bold text-[#7A542E]">
                {isVip ? "우수고객감사 / 정기구매 혜택" : "첫 구매 / 정기구매 혜택"}
              </th>
              <th className="px-3.5 py-2.5 font-bold text-[#1D1B18]">포인트 적용 시 체감가</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E8DC] text-[#1D1B18]">
            {PROMO_TIERS.map((tier) => (
              <tr key={tier.priceId}>
                <td className="px-3.5 py-2.5 font-semibold">{tier.boxes}개 (15포×{tier.boxes})</td>
                <td className="px-3.5 py-2.5 text-[#6D665C]">{tier.regularPrice.toLocaleString()}원</td>
                <td className="px-3.5 py-2.5 font-bold text-[#8A4B08]">+{tier.giftPoint.toLocaleString()}P</td>
                <td className="px-3.5 py-2.5 font-bold text-[#504530]">{tier.effectivePrice.toLocaleString()}원</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {onSubscribeClick && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onSubscribeClick}
            className="text-[12px] md:text-[13px] font-bold text-[#504530] hover:underline flex items-center gap-1"
          >
            정기구매 매회 할인 신청하러 가기 →
          </button>
        </div>
      )}
    </div>
  );
}
