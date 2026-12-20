"use client";

import React, { useEffect, useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import { getActiveOrderSource, clearOrderSource } from "@/lib/orderSource";

export default function DesktopPaymentSuccess() {
  const [orderId, setOrderId] = useState<string | null>(null);
  const [amount, setAmount] = useState<string | null>(null);
  const [rawAmount, setRawAmount] = useState<number>(0);
  const [rewardPoint, setRewardPoint] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [userGrade, setUserGrade] = useState<string>("");
  const [virtualAccount, setVirtualAccount] = useState<any>(null);
  const [isFirstPurchaseReward, setIsFirstPurchaseReward] = useState<boolean>(false);
  const [isVipReward, setIsVipReward] = useState<boolean>(false);
  const fetchStarted = React.useRef(false);

  useEffect(() => {
    if (fetchStarted.current) return;
    fetchStarted.current = true;

    const urlParams = new URLSearchParams(window.location.search);
    const orderIdRaw = urlParams.get("orderId");
    const parsedOrderId = orderIdRaw ? orderIdRaw.replace(/^order_/, "") : null;
    const amountParam = urlParams.get("amount");
    const paymentKey = urlParams.get("paymentKey");
    const fallbackMethod = sessionStorage.getItem("selectedPaymentMethod") || "결제수단";

    if (parsedOrderId) setOrderId(parsedOrderId);
    if (amountParam) {
      setAmount("₩" + Number(amountParam).toLocaleString());
      setRawAmount(Number(amountParam));
    }
    
    setPaymentMethod("");

    const pendingOrderStr = sessionStorage.getItem('pendingOrderInfo');
    const userId = localStorage.getItem("customerId") || localStorage.getItem("userId");
    
    if (pendingOrderStr && userId) {
      try {
        const pendingOrder = JSON.parse(pendingOrderStr);
        // Points are now safely deducted on the backend during /api/order/confirm transaction
      } catch(e) {}
    }

    const fetchProfile = () => {
      if (userId) {
        fetch(`/api/profile?customerId=${userId}`)
          .then(res => res.json())
          .then(data => {
            if (data.success && data.data) {
              setTotalPoints(Number(data.data.point) || 0);
              setUserGrade(String(data.data.grade));
            }
          })
          .catch(console.error);
      }
    };

    let pendingAddressObj = null;
    const pendingAddressStr = sessionStorage.getItem("pendingAddress");
    if (pendingAddressStr) {
      try {
        pendingAddressObj = JSON.parse(pendingAddressStr);
      } catch(e) {}
    }

    let pendingOrderObj: any = null;
    if (pendingOrderStr) {
      try {
        pendingOrderObj = JSON.parse(pendingOrderStr);
      } catch(e) {}
    }

    // Always ensure userId and channelSource are in orderInfo
    if (!pendingOrderObj) pendingOrderObj = {};
    if (!pendingOrderObj.userId) {
      pendingOrderObj.userId = userId;
    }
    if (!pendingOrderObj.channelSource) {
      pendingOrderObj.channelSource = getActiveOrderSource();
    }

    if (paymentKey && orderIdRaw && amountParam) {
      // Normal checkout flow — confirm with Toss
      fetch("/api/order/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          paymentKey, 
          orderId: orderIdRaw, 
          amount: amountParam,
          pendingAddress: pendingAddressObj,
          orderInfo: pendingOrderObj,
          clientType: 'WIDGET'
        })
      })
      .then(res => res.json().catch(() => ({ success: false, message: 'Invalid JSON response from server' })))
      .then(data => {
        if (data.success && data.payment) {
          let realMethod = data.payment.method || data.payment.type;
          if (data.payment.easyPay?.provider) realMethod = data.payment.easyPay.provider;
          if (data.payment.card && !data.payment.easyPay) realMethod = "카드";
          if (data.payment.transfer) realMethod = "계좌이체";
          if (data.payment.virtualAccount) {
            realMethod = "가상계좌";
            setVirtualAccount(data.payment.virtualAccount);
          }
          if (data.payment.mobilePhone) realMethod = "휴대폰";
          if (realMethod === "QUICK_TRANSFER") realMethod = "퀵계좌이체";
          if (realMethod) {
            setPaymentMethod(realMethod);
            sessionStorage.setItem("selectedPaymentMethod", realMethod);
          }
          if (data.rewardPoint !== undefined && data.rewardPoint !== null) {
            setRewardPoint(Number(data.rewardPoint));
          }
          if (typeof data.isFirstPurchaseReward === "boolean") {
            setIsFirstPurchaseReward(data.isFirstPurchaseReward);
          }
          if (typeof data.isVipReward === "boolean") {
            setIsVipReward(data.isVipReward);
          }
          clearOrderSource();
        } else {
          console.error("[DesktopPaymentSuccess] confirm failed:", data);
          let msg = data.message || JSON.stringify(data);
          if (msg.includes("현대카드") || msg.includes("우리카드") || msg.includes("하나카드")) {
            msg = "죄송합니다.\n현대카드, 우리카드, 하나카드는 현재 결제 서비스 준비중입니다. 다른 카드사를 선택해주세요.";
          } else if (msg.includes("업체 사정으로 결제가 중지되었습니다")) {
            msg = "죄송합니다. 선택하신 카드사(결제수단)는 아직 가맹점 승인 심사 중이거나 서비스 준비 중입니다. 다른 카드사를 선택해주세요.";
          } else {
            msg = "주문 저장 실패: " + msg;
          }
          alert(msg);
          
          let returnUrl = "/cart";
          if (typeof window !== 'undefined') {
            const pendingOrderStr = sessionStorage.getItem('pendingOrderInfo');
            if (pendingOrderStr) {
              try {
                const pendingOrderObj = JSON.parse(pendingOrderStr);
                if (pendingOrderObj.source === "buy" && pendingOrderObj.priceId) {
                  returnUrl = "/order?source=buy&priceId=" + pendingOrderObj.priceId;
                } else if (pendingOrderObj.source === "reorder" && pendingOrderObj.reorderId) {
                  returnUrl = "/order?source=reorder&orderId=" + pendingOrderObj.reorderId;
                } else if (pendingOrderObj.source === "cart") {
                  returnUrl = "/order?source=cart";
                }
              } catch(e) {}
            }
            window.location.replace(returnUrl);
          }
        }
      })
      .catch(err => {
        console.error(err);
        alert("[DEBUG] 네트워크 오류: " + err.message);
        setPaymentMethod(fallbackMethod);
      })
      .finally(() => {
        fetchProfile();
      });
    } else if (parsedOrderId && userId) {
      // Billing flow — fetch order details from DB
      fetch(`/api/order-detail?id=${parsedOrderId}&customerId=${userId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.order) {
            const o = data.order;
            setAmount("₩" + Number(o.total_price).toLocaleString());
            setRawAmount(Number(o.total_price));
            setPaymentMethod(o.payment_method || fallbackMethod);
            if (o.reward_point !== undefined && o.reward_point !== null) {
              setRewardPoint(Number(o.reward_point));
            }
            if (Number(o.is_vip_reward) === 1) {
              setIsVipReward(true);
            }
          } else {
            setPaymentMethod(fallbackMethod);
          }
        })
        .catch(() => setPaymentMethod(fallbackMethod))
        .finally(() => {
          fetchProfile();
        });
    } else {
      setPaymentMethod(fallbackMethod);
      fetchProfile();
    }

    if (pendingAddressStr) {
      sessionStorage.removeItem("pendingAddress");
    }
    
    sessionStorage.removeItem('pendingOrderInfo');
  }, []);

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col font-['Inter']" style={{ writingMode: 'horizontal-tb' }}>
      <Header />
      <main className="flex-grow flex flex-col items-center justify-center p-md">
        <div className="w-full max-w-[600px] mt-8 pb-xl">
          <div className="bg-surface-container-lowest rounded-2xl p-xl shadow-[0_4px_24px_rgba(80,69,48,0.04)] border border-surface-container flex flex-col items-center text-center opacity-0 animate-fade-up">
            {/* Success Icon */}
            <div className="w-24 h-24 rounded-full bg-primary-fixed flex items-center justify-center mb-md shadow-sm">
              <span className="material-symbols-outlined filled text-primary" style={{ fontSize: "48px" }}>check_circle</span>
            </div>
            {/* Headlines */}
            <h1 className="font-headline-lg text-headline-lg text-primary mb-sm">결제가 완료되었습니다</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-xl">주문해주셔서 감사합니다</p>

            {rawAmount > 0 && userGrade !== "8" && (() => {
              const earned = rewardPoint !== null ? rewardPoint : Math.round(rawAmount * 0.01);
              if (earned <= 0) return null;
              return (
                <div className="w-full text-center mb-6 opacity-0 animate-fade-up delay-100">
                  <p className="text-[14px] text-primary font-medium bg-[#f2e0c3]/50 py-3 px-5 rounded-xl inline-flex flex-wrap items-center justify-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">volunteer_activism</span>
                    <span>배송이 완료되면</span>
                    {(isVipReward || isFirstPurchaseReward) && (
                      <span className="inline-flex items-center rounded-md bg-[#8A4B08] px-2 py-0.5 text-[12px] font-bold text-white">
                        {isVipReward ? "우수고객감사" : "첫구매 혜택"}
                      </span>
                    )}
                    <strong>{earned.toLocaleString()}원(전체 포인트: {(totalPoints + earned).toLocaleString()}원)</strong>
                    <span>이 적립됩니다.</span>
                  </p>
                </div>
              );
            })()}
            
            {/* Order Summary Card */}
            <div className="w-full bg-surface-container rounded-lg p-md mb-xl text-left opacity-0 animate-fade-up delay-100 border border-outline-variant/30">
              <div className="flex flex-col gap-sm">
                <div className="flex justify-between items-center py-sm border-b border-outline-variant/20">
                  <span className="font-label-md text-label-md text-on-surface-variant">주문 번호</span>
                  <span className="font-body-md text-body-md text-on-surface font-medium">{orderId || "-"}</span>
                </div>
                <div className="flex justify-between items-center py-sm border-b border-outline-variant/20">
                  <span className="font-label-md text-label-md text-on-surface-variant">결제 수단</span>
                  <span className="font-body-md text-body-md text-on-surface">{paymentMethod || "-"}</span>
                </div>
                {virtualAccount && (
                  <>
                    <div className="flex justify-between items-center py-sm border-b border-outline-variant/20">
                      <span className="font-label-md text-label-md text-on-surface-variant">입금 은행</span>
                      <span className="font-body-md text-body-md text-on-surface font-medium">{virtualAccount.bank}</span>
                    </div>
                    <div className="flex justify-between items-center py-sm border-b border-outline-variant/20">
                      <span className="font-label-md text-label-md text-on-surface-variant">계좌 번호</span>
                      <span className="font-body-md text-body-md text-primary font-bold">{virtualAccount.accountNumber}</span>
                    </div>
                    <div className="flex justify-between items-center py-sm border-b border-outline-variant/20">
                      <span className="font-label-md text-label-md text-on-surface-variant">예금주</span>
                      <span className="font-body-md text-body-md text-on-surface">{virtualAccount.customerName}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between items-center pt-sm">
                  <span className="font-label-md text-label-md text-on-surface-variant">총 결제 금액</span>
                  <span className="font-headline-md text-headline-md text-primary font-semibold">{amount || "-"}</span>
                </div>
              </div>
            </div>
            {/* Action Buttons */}
            <div className="w-full flex flex-col gap-sm opacity-0 animate-fade-up delay-200">
              <button onClick={() => window.location.href = "/"} className="w-full py-md bg-primary text-on-primary rounded-full font-label-md text-label-md hover:bg-primary/90 transition-colors duration-200 active:scale-[0.98]">
                쇼핑 계속하기
              </button>
              <button onClick={() => window.location.href = "/mypage/order"} className="w-full py-md bg-transparent text-primary border border-outline-variant rounded-full font-label-md text-label-md hover:bg-surface-container-low transition-colors duration-200 active:scale-[0.98]">
                주문 내역 보기
              </button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
