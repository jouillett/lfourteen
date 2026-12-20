"use client";

import React, { useEffect, useState } from "react";
import { PROMO_TIERS } from "@/lib/rewardTiers";

export type PromoRewardType = "first_purchase" | "vip_thank_you" | "regular" | null;

interface PromoBenefitPopupProps {
  productId: number;
  rewardType: PromoRewardType;
  firstPurchaseEligible: boolean | null;
  purchaseCount?: number;
  isLoggedIn: boolean;
  onSelectBenefitAction?: () => void;
  onSubscribeClick?: () => void;
}

const HIDE_GENERAL_KEY = "l14_promo_popup_hide_until";
const HIDE_VIP_PREFIX = "l14_vip_popup_dismissed_";

export default function PromoBenefitPopup({
  productId,
  rewardType,
  firstPurchaseEligible,
  purchaseCount = 0,
  isLoggedIn,
  onSelectBenefitAction,
  onSubscribeClick,
}: PromoBenefitPopupProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"first_purchase" | "vip_thank_you" | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Never show general benefit popup on special band (/갱년기학교) or confidential users
    if (productId === 7) return;
    const grade = localStorage.getItem("customerGrade");
    if (grade === "7" || grade === "8") return;

    const forceType = sessionStorage.getItem("forcePromoPopup");

    if (rewardType === "vip_thank_you") {
      const vipKey = `${HIDE_VIP_PREFIX}${purchaseCount || 10}`;
      const hiddenUntil = Number(localStorage.getItem(vipKey) || "0");
      if (forceType === "vip") {
        sessionStorage.removeItem("forcePromoPopup");
        setMode("vip_thank_you");
        setOpen(true);
        return;
      }
      if (Date.now() > hiddenUntil) {
        setMode("vip_thank_you");
        setOpen(true);
      }
      return;
    }

    // For logged-in users, wait until eligibility is fetched; do NOT show first-purchase popup to regular repeat buyers
    if (isLoggedIn) {
      if (firstPurchaseEligible !== true) return;
    }

    const hiddenUntil = Number(localStorage.getItem(HIDE_GENERAL_KEY) || "0");
    if (Date.now() > hiddenUntil) {
      setMode("first_purchase");
      setOpen(true);
    }
  }, [productId, rewardType, firstPurchaseEligible, purchaseCount, isLoggedIn]);

  if (!open || !mode) return null;

  const isVip = mode === "vip_thank_you";

  const handleCloseToday = () => {
    if (typeof window !== "undefined") {
      const tomorrow = Date.now() + 24 * 60 * 60 * 1000;
      if (isVip) {
        localStorage.setItem(`${HIDE_VIP_PREFIX}${purchaseCount || 10}`, String(tomorrow));
      } else {
        localStorage.setItem(HIDE_GENERAL_KEY, String(tomorrow));
      }
    }
    setOpen(false);
  };

  const handleAction = () => {
    setOpen(false);
    onSelectBenefitAction?.();
  };

  const handleSubscribe = () => {
    setOpen(false);
    onSubscribeClick?.();
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-benefit-popup-title"
    >
      <div className="relative w-full max-w-[430px] rounded-2xl border border-[#DFD2BE] bg-[#FFFBF5] shadow-2xl overflow-hidden">
        {/* Top Accent Header */}
        <div
          className={`px-5 pt-5 pb-4 text-white relative ${
            isVip
              ? "bg-gradient-to-br from-[#5C3A16] via-[#7A4E1D] to-[#4A3219]"
              : "bg-gradient-to-br from-[#464837] via-[#504530] to-[#3B3324]"
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="팝업 닫기"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>

          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold tracking-wide text-[#FFF3DB] mb-2">
            {isVip
              ? `👑 누적 ${purchaseCount > 0 ? purchaseCount : 10}회 구매 달성 · 우수고객 특별 지정`
              : "🎁 공식몰(L14) 단독 · 네이버/쿠팡 미제공"}
          </span>

          <h2
            id="promo-benefit-popup-title"
            className="text-[20px] sm:text-[22px] font-bold leading-snug text-white"
          >
            {isVip ? (
              <>
                우수고객감사 특별 혜택!
                <br />
                <span className="text-[#FFE0A3]">최대 30,000P</span> 다시 드립니다
              </>
            ) : (
              <>
                가입 즉시 <span className="text-[#FFE0A3]">3,000P</span> + 첫 구매
                <br />
                <span className="text-[#FFE0A3]">최대 30,000P</span> 추가 선물!
              </>
            )}
          </h2>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-3.5">
          <p className="text-[13px] text-[#4B463D] leading-relaxed">
            {isVip ? (
              <>
                변함없이 엘포틴을 사랑해 주셔서 감사합니다. 이번 주문에 한해 기존 1% 대신{" "}
                <strong className="text-[#1D1B18]">5,000P ~ 30,000P 우수고객감사 포인트</strong>를
                적립해 드립니다(배송완료 시 지급).
              </>
            ) : (
              <>
                신규 가입 즉시 <strong className="text-[#1D1B18]">3,000P</strong>를 첫 결제에 바로 사용하시고, 배송완료 시{" "}
                <strong className="text-[#1D1B18]">5,000P ~ 30,000P</strong>를 추가 적립해 드려{" "}
                <strong className="text-[#1D1B18]">다음 구매부터</strong> 바로 사용하실 수 있습니다.
              </>
            )}
          </p>

          {/* Compact Tier Card */}
          <div className="rounded-xl border border-[#E6DAC7] bg-white overflow-hidden">
            <div className="grid grid-cols-3 bg-[#F6EFE4] px-3 py-2 text-[11px] font-bold text-[#5A5043] border-b border-[#E6DAC7]">
              <span>옵션</span>
              <span className="text-center text-[#8A4B08]">
                {isVip ? "우수고객감사" : "첫 구매 선물"}
              </span>
              <span className="text-right">포인트 체감가</span>
            </div>
            <div className="divide-y divide-[#F2EADF]">
              {PROMO_TIERS.map((tier) => (
                <div
                  key={tier.priceId}
                  className="grid grid-cols-3 items-center px-3 py-2 text-[12px] sm:text-[13px]"
                >
                  <span className="font-semibold text-[#1D1B18]">
                    {tier.boxes}개 ({tier.regularPrice.toLocaleString()}원)
                  </span>
                  <span className="text-center font-bold text-[#8A4B08]">
                    +{tier.giftPoint.toLocaleString()}P
                  </span>
                  <span className="text-right font-bold text-[#504530]">
                    {tier.effectivePrice.toLocaleString()}원
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#FBF4E9] border border-[#EBDCC6] px-3 py-2 text-[12px] text-[#5C4D39] flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-[#8A4B08]">autorenew</span>
            <span>
              <strong>정기구매</strong> 신청 시 매 회차 동일 포인트가 자동 할인됩니다!
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={handleAction}
              className="w-full py-3 rounded-xl bg-[#504530] hover:bg-[#3F3625] text-white font-bold text-[14px] shadow-sm transition-colors cursor-pointer"
            >
              {isVip ? "우수고객감사 혜택으로 구매하기" : "첫 구매 선물 받고 구매하기"}
            </button>
            {onSubscribeClick && (
              <button
                type="button"
                onClick={handleSubscribe}
                className="w-full py-2.5 rounded-xl bg-[#F2E7D6] hover:bg-[#EADBC4] text-[#504530] font-semibold text-[13px] transition-colors cursor-pointer"
              >
                정기구매로 매회 최대 30,000P 할인받기
              </button>
            )}
          </div>

          {/* Footer Dismiss */}
          <div className="flex items-center justify-between pt-1 border-t border-[#EEE5D8] text-[12px] text-[#7D7568]">
            <button
              type="button"
              onClick={handleCloseToday}
              className="hover:text-[#1D1B18] underline underline-offset-2 cursor-pointer"
            >
              오늘 하루 보지 않기
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-medium hover:text-[#1D1B18] cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
