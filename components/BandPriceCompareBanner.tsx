"use client";

import React from "react";
import { BAND_SPECIAL_TIERS, SPECIAL_BAND_NAME } from "@/lib/specialBand";

export default function BandPriceCompareBanner() {
  return (
    <div className="w-full rounded-2xl border border-[#C6C7B3] bg-gradient-to-br from-[#F7F8F2] via-[#F2F3EA] to-[#EAECE0] p-5 md:p-6 shadow-sm mb-6">
      <div className="flex flex-col gap-1.5 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#464837] px-3 py-1 text-[11px] font-bold tracking-wide text-white">
            {SPECIAL_BAND_NAME} 회원 전용 시크릿 특가
          </span>
          <span className="inline-flex items-center rounded-full bg-[#DC2626] px-2.5 py-1 text-[11px] font-bold text-white">
            최대 20,000원 (23% OFF)
          </span>
        </div>
        <h2 className="text-[19px] md:text-[22px] font-bold text-[#1D1B18] leading-snug mt-1">
          네이버 스마트스토어 정상가보다 <span className="text-[#B91C1C]">최대 20,000원 더 저렴합니다</span>
        </h2>
        <p className="text-[13px] md:text-[14px] text-[#4B463D] leading-relaxed">
          네이버 스마트스토어·일반몰에서는 정가(1개 65,000원~12개 480,000원)로 판매 중인 제품이지만,{" "}
          <strong className="text-[#1D1B18]">{SPECIAL_BAND_NAME} 밴드 회원님</strong>께만 첫 구매 1회 한정 특별 할인가 + 무료배송 혜택을 드립니다.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D4D5C4] bg-white">
        <table className="w-full text-left text-[12px] md:text-[13px] whitespace-nowrap">
          <thead className="bg-[#EFF0E6] text-[#464837] border-b border-[#D4D5C4]">
            <tr>
              <th className="px-3.5 py-2.5 font-bold">수량 옵션</th>
              <th className="px-3.5 py-2.5 font-bold">네이버·일반몰 정상가</th>
              <th className="px-3.5 py-2.5 font-bold text-[#464837]">{SPECIAL_BAND_NAME} 1회 특가</th>
              <th className="px-3.5 py-2.5 font-bold text-[#B91C1C]">즉시 할인 혜택</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEEE4] text-[#1D1B18]">
            {BAND_SPECIAL_TIERS.map((tier) => (
              <tr key={tier.priceId}>
                <td className="px-3.5 py-2.5 font-semibold">{tier.boxes}개 (15포×{tier.boxes})</td>
                <td className="px-3.5 py-2.5 text-[#8A857C] line-through">
                  {tier.regularPrice.toLocaleString()}원
                </td>
                <td className="px-3.5 py-2.5 font-bold text-[#1D1B18]">
                  {tier.specialPrice.toLocaleString()}원
                </td>
                <td className="px-3.5 py-2.5">
                  <span className="inline-flex items-center rounded-md bg-[#FEE2E2] px-2 py-0.5 text-[11px] md:text-[12px] font-bold text-[#B91C1C]">
                    -{tier.discountAmount.toLocaleString()}원 ({tier.discountPercent}% OFF)
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11.5px] md:text-[12px] text-[#5C594B]">
        ※ 본 특가는 {SPECIAL_BAND_NAME} 링크로 가입하신 회원의 <strong>첫 구매 1회 한정</strong>으로 적용되며, 무료배송(롯데택배) 혜택이 포함됩니다.
      </p>
    </div>
  );
}
