"use client";

import React, { useEffect, useState } from "react";
import { isSessionExpired, clearUserSession } from "../../lib/session";
import { SPECIAL_BAND_NAME, SPECIAL_BAND_PATH } from "../../lib/specialBand";
import { saveOrderSource } from "../../lib/orderSource";

export default function BandwalkGuard({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function checkAccess() {
      if (typeof window === "undefined") return;

      // Set cookies and session storage so all login/signup links keep this destination
      document.cookie = "bandwalk_entry=1; path=/; max-age=7200";
      document.cookie = `oauth_redirect=${encodeURIComponent(SPECIAL_BAND_PATH)}; path=/; max-age=7200`;
      sessionStorage.setItem("bandwalkRedirect", SPECIAL_BAND_PATH);
      sessionStorage.setItem("specialEntry", "bandwalk");
      saveOrderSource(SPECIAL_BAND_NAME);

      if (isSessionExpired()) {
        clearUserSession();
        alert("1시간 동안 활동이 없어 안전을 위해 자동 로그아웃되었습니다.");
        window.location.href = `/login?redirect=${encodeURIComponent(SPECIAL_BAND_PATH)}`;
        return;
      }

      const loggedIn = localStorage.getItem("isLoggedIn") === "true";
      const customerId = localStorage.getItem("customerId") || localStorage.getItem("userId");

      if (loggedIn) {
        let currentGrade = localStorage.getItem("customerGrade");

        // Verify latest grade from server to ensure fresh state
        if (customerId) {
          try {
            const res = await fetch(`/api/customer-name?customerId=${customerId}`, { cache: "no-store" });
            const data = await res.json();
            if (data.success && data.grade !== undefined && data.grade !== null) {
              currentGrade = String(data.grade);
              localStorage.setItem("customerGrade", currentGrade);
            }
          } catch (e) {
            console.error("Failed to verify customer grade:", e);
          }
        }

        if (!isMounted) return;

        // If logged in, only grade '7' is allowed to access
        if (currentGrade === "7") {
          setAuthorized(true);
        } else {
          setAuthorized(false);
          alert(`${SPECIAL_BAND_NAME} 밴드 전용 혜택 페이지입니다.\n(이미 혜택을 이용하셨거나 일반 회원인 경우 메인 페이지로 이동합니다)`);
          window.location.href = "/";
        }
      } else {
        // Not logged in: allow band members to view special prices and sign up
        setAuthorized(true);
      }
    }

    checkAccess();

    return () => {
      isMounted = false;
    };
  }, []);

  if (authorized === null) {
    return (
      <div className="min-h-screen bg-[#FFF8F3] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return (
    <>
      {/* Exclusive Top Promo Banner */}
      <div className="bg-[#464837] text-white py-2 px-4 text-center text-[12.5px] sm:text-[13.5px] font-medium tracking-tight shadow-sm flex items-center justify-center gap-1.5">
        <span className="material-symbols-outlined text-[16px] text-[#f2e0c3]">local_florist</span>
        <span>{SPECIAL_BAND_NAME} 밴드 회원 전용 첫 구매 1회 특별 혜택가</span>
      </div>
      {children}
    </>
  );
}
