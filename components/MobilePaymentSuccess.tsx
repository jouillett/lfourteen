"use client";

import React, { useEffect, useState } from "react";
import { getActiveOrderSource, clearOrderSource } from "@/lib/orderSource";

export default function MobilePaymentSuccess() {
  const [orderId, setOrderId] = useState<string | null>(null);
  const [amount, setAmount] = useState<string | null>(null);
  const [rawAmount, setRawAmount] = useState<number>(0);
  const [rewardPoint, setRewardPoint] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [userGrade, setUserGrade] = useState<string>("");
  const [virtualAccount, setVirtualAccount] = useState<any>(null);
  const [visible, setVisible] = useState(false);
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

    const pendingOrderStr = sessionStorage.getItem("pendingOrderInfo");
    const userId = localStorage.getItem("customerId") || localStorage.getItem("userId");

    if (pendingOrderStr && userId) {
      try {
        const pendingOrder = JSON.parse(pendingOrderStr);
        // Points are now safely deducted on the backend during /api/order/confirm transaction
      } catch (e) {}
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
      // Normal checkout flow
      fetch("/api/order/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          paymentKey, 
          orderId: orderIdRaw, 
          amount: amountParam,
          pendingAddress: pendingAddressObj,
          orderInfo: pendingOrderObj,
          clientType: 'API'
        }),
      })
        .then((res) => res.json().catch(() => ({ success: false, message: 'Invalid JSON response from server' })))
        .then((data) => {
          if (data.success && data.payment) {
            let m = data.payment.method || data.payment.type;
            if (data.payment.easyPay?.provider) m = data.payment.easyPay.provider;
            if (data.payment.card && !data.payment.easyPay) m = "카드";
            if (data.payment.transfer) m = "계좌이체";
            if (data.payment.virtualAccount) {
              m = "가상계좌";
              setVirtualAccount(data.payment.virtualAccount);
            }
            if (data.payment.mobilePhone) m = "휴대폰";
            if (m === "QUICK_TRANSFER") m = "퀵계좌이체";
            if (m) {
              setPaymentMethod(m);
              sessionStorage.setItem("selectedPaymentMethod", m);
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
            console.error("[MobilePaymentSuccess] confirm failed:", data);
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
        .catch((err) => {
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

    // Clean up sessionStorage
    sessionStorage.removeItem("pendingAddress");
    sessionStorage.removeItem("pendingOrderInfo");

    // Trigger fade-in after mount
    requestAnimationFrame(() => setTimeout(() => setVisible(true), 50));
  }, []);

  const fadeStyle = (delay = 0): React.CSSProperties => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(20px)",
    transition: `opacity 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
  });

  return (
    <div style={{
      backgroundColor: "#FFF8F3",
      color: "#1F1B15",
      height: "100dvh",
      display: "flex",
      flexDirection: "column",
      fontFamily: "Inter, 'Noto Sans KR', sans-serif",
      overflow: "hidden",
      writingMode: "horizontal-tb",
    }}>
      {/* Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@400,1&display=swap');
        .mat-icon { font-family: 'Material Symbols Outlined'; font-style: normal; font-size: 48px; color: #504530; font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; user-select: none; }
      `}</style>

      {/* Main — centered content */}
      <main style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 24px 24px",
      }}>
        <div style={{ width: "100%", maxWidth: "384px", display: "flex", flexDirection: "column", alignItems: "center" }}>

          {/* Success icon */}
          <div style={{
            ...fadeStyle(0),
            width: 96, height: 96, borderRadius: "50%",
            backgroundColor: "#f2e0c3",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: 24,
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}>
            <span className="mat-icon">check_circle</span>
          </div>

          {/* Headline */}
          <h1 style={{
            ...fadeStyle(0),
            fontSize: 28, lineHeight: "36px", fontWeight: 600,
            letterSpacing: "-0.02em", color: "#504530",
            marginBottom: 12, textAlign: "center", whiteSpace: "nowrap",
          }}>결제가 완료되었습니다</h1>

          {/* Sub */}
          <p style={{
            ...fadeStyle(100),
            fontSize: 17, lineHeight: "26px", fontWeight: 400,
            color: "#4b463d", marginBottom: rawAmount > 0 ? 24 : 64, textAlign: "center",
          }}>주문해주셔서 감사합니다</p>

          {rawAmount > 0 && userGrade !== "8" && (() => {
            const earned = rewardPoint !== null ? rewardPoint : Math.round(rawAmount * 0.01);
            if (earned <= 0) return null;
            return (
              <div style={{
                width: '100%',
                textAlign: 'center',
                marginBottom: '32px',
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(10px)',
                transition: 'opacity 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) 0.1s, transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) 0.1s'
              }}>
                <p style={{
                  fontSize: '14px', color: '#504530', fontWeight: 500,
                  backgroundColor: 'rgba(242, 224, 195, 0.5)',
                  padding: '12px 16px', borderRadius: '12px',
                  display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}>
                  <span className="material-symbols-outlined" style={{fontSize: '18px'}}>volunteer_activism</span>
                  <span>배송이 완료되면</span>
                  {(isVipReward || isFirstPurchaseReward) && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center',
                      backgroundColor: '#8A4B08', color: '#ffffff',
                      fontSize: '12px', fontWeight: 700,
                      padding: '2px 8px', borderRadius: '6px'
                    }}>
                      {isVipReward ? "우수고객감사" : "첫구매 혜택"}
                    </span>
                  )}
                  <strong style={{fontWeight: 700}}>{earned.toLocaleString()}원(전체 포인트: {(totalPoints + earned).toLocaleString()}원)</strong>
                  <span>이 적립됩니다.</span>
                </p>
              </div>
            );
          })()}

          {/* Summary Card */}
          <div style={{
            ...fadeStyle(200),
            width: "100%",
            backgroundColor: "#f3ede8",
            borderRadius: 16,
            padding: 20,
            border: "1px solid rgba(206,197,185,0.3)",
          }}>
            {/* Order ID */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, borderBottom: "1px solid rgba(206,197,185,0.2)" }}>
              <span style={{ fontSize: 14, lineHeight: "20px", letterSpacing: "0.01em", fontWeight: 500, color: "#4b463d" }}>주문 번호</span>
              <span style={{ fontSize: 16, lineHeight: "24px", fontWeight: 500, color: "#1F1B15" }}>{orderId || "-"}</span>
            </div>
            {/* Payment method */}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(206, 197, 185, 0.3)' }}>
              <span style={{ fontSize: '14px', color: '#8a857d' }}>결제 수단</span>
              <span style={{ fontSize: '15px', color: '#4b463d' }}>{paymentMethod || "-"}</span>
            </div>
            {virtualAccount && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(206, 197, 185, 0.3)' }}>
                  <span style={{ fontSize: '14px', color: '#8a857d' }}>입금 은행</span>
                  <span style={{ fontSize: '15px', color: '#4b463d', fontWeight: 500 }}>{virtualAccount.bank}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(206, 197, 185, 0.3)' }}>
                  <span style={{ fontSize: '14px', color: '#8a857d' }}>계좌 번호</span>
                  <span style={{ fontSize: '15px', color: '#941F32', fontWeight: 700 }}>{virtualAccount.accountNumber}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(206, 197, 185, 0.3)' }}>
                  <span style={{ fontSize: '14px', color: '#8a857d' }}>예금주</span>
                  <span style={{ fontSize: '15px', color: '#4b463d' }}>{virtualAccount.customerName}</span>
                </div>
              </>
            )}
            {/* Total */}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px' }}>
              <span style={{ fontSize: 14, lineHeight: "20px", letterSpacing: "0.01em", fontWeight: 500, color: "#4b463d" }}>총 결제 금액</span>
              <span style={{ fontSize: 24, lineHeight: "32px", letterSpacing: "-0.01em", fontWeight: 600, color: "#504530" }}>{amount || "-"}</span>
            </div>
          </div>

        </div>
      </main>

      {/* Bottom buttons */}
      <div style={{
        ...fadeStyle(300),
        width: "100%",
        display: "flex", flexDirection: "column", gap: 12,
        padding: "16px 24px 48px",
        backgroundColor: "#FFF8F3",
      }}>
        <button
          onClick={() => (window.location.href = "/")}
          style={{
            width: "100%", padding: "16px 0",
            backgroundColor: "#504530", color: "#ffffff",
            border: "none", borderRadius: 9999,
            fontSize: 14, fontWeight: 500, letterSpacing: "0.01em",
            cursor: "pointer", fontFamily: "inherit",
          }}
        >쇼핑 계속하기</button>
        <button
          onClick={() => (window.location.href = "/mypage/order")}
          style={{
            width: "100%", padding: "16px 0",
            backgroundColor: "transparent", color: "#504530",
            border: "1px solid #cec5b9", borderRadius: 9999,
            fontSize: 14, fontWeight: 500, letterSpacing: "0.01em",
            cursor: "pointer", fontFamily: "inherit",
          }}
        >주문 내역 보기</button>
      </div>
    </div>
  );
}
