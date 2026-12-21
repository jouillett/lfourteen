"use client";

import React, { useEffect, useRef, useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import ReelsSection from "./ReelsSection";
import OfficialBenefitBanner from "./OfficialBenefitBanner";
import OptionBenefitPreview from "./OptionBenefitPreview";
import { getPromoTierByPriceId } from "@/lib/rewardTiers";
import { getBandSpecialTierByPriceId, SPECIAL_BAND_PATH } from "@/lib/specialBand";
import BandPriceCompareBanner from "./BandPriceCompareBanner";
import BandOptionDiscountPreview from "./BandOptionDiscountPreview";
import PromoBenefitPopup, { PromoRewardType } from "./PromoBenefitPopup";
import ProductQuickSummary from "./ProductQuickSummary";

export default function DesktopHome({ initialReviewCount = 0, averageRating = 5.0, initialQnaCount = 0, topReviews = [], productId = 1 }: { initialReviewCount?: number, averageRating?: number, initialQnaCount?: number, topReviews?: any[], productId?: number }) {
  const productConfigs = {
    1: {
      prices: {
        "1": "65,000원",
        "2": "110,000원",
        "3": "270,000원",
        "4": "480,000원",
      },
      options: [
        { value: "1", label: "1개: 65,000원" },
        { value: "2", label: "2개: 110,000원" },
        { value: "3", label: "6개: 270,000원" },
        { value: "4", label: "12개: 480,000원" },
      ]
    },
    2: {
      prices: {
        "5": "45,000원",
        "6": "85,000원",
        "7": "250,000원",
        "8": "480,000원",
      },
      options: [
        { value: "5", label: "1개: 45,000원" },
        { value: "6", label: "2개: 85,000원" },
        { value: "7", label: "6개: 250,000원" },
        { value: "8", label: "12개: 480,000원" },
      ]
    },
    7: {
      prices: {
        "13": "50,000원",
        "14": "95,000원",
        "15": "250,000원",
        "16": "470,000원",
      },
      options: [
        { value: "13", label: "1개: 50,000원" },
        { value: "14", label: "2개: 95,000원" },
        { value: "15", label: "6개: 250,000원" },
        { value: "16", label: "12개: 470,000원" },
      ]
    }
  };
  const config = productConfigs[productId as 1 | 2 | 7] || productConfigs[1];
  const prices = config.prices as Record<string, string>;
  const initialValue = Object.keys(prices)[0];

  const [totalAmount, setTotalAmount] = useState(prices[initialValue]);
  const [selectedPriceId, setSelectedPriceId] = useState<string>(initialValue);
  const [firstPurchaseEligible, setFirstPurchaseEligible] = useState<boolean | null>(null);
  const [rewardType, setRewardType] = useState<PromoRewardType>(null);
  const [purchaseCount, setPurchaseCount] = useState<number>(0);
  const [reviewCount, setReviewCount] = useState<number>(initialReviewCount);
  const [qnaCount, setQnaCount] = useState<number>(initialQnaCount);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hasOrder, setHasOrder] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [nameSubmitting, setNameSubmitting] = useState(false);
  const [showDeliveryPopup, setShowDeliveryPopup] = useState(false);
  const [showPolicyPopup, setShowPolicyPopup] = useState(false);
  const [cartToast, setCartToast] = useState(false);
  const nameResolverRef = React.useRef<((name: string | null) => void) | null>(null);



  const handlePriceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedPriceId(val);
    if (prices[val]) setTotalAmount(prices[val]);
  };

  const executeAddToCart = async (pricedId: number, force = false) => {
    const customerId = localStorage.getItem("customerId") || localStorage.getItem("userId");
    try {
      const res = await fetch("/api/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId,
          product_id: 1,
          priced_id: pricedId,
          quantity: 1,
          force
        })
      });

      const data = await res.json();
      if (data.exists && !force) {
        if (window.confirm("이미 선택한 옵션입니다. 그래도 추가하시겠습니까?")) {
          executeAddToCart(pricedId, true);
        }
      } else if (data.success) {
        window.dispatchEvent(new Event("cartUpdated"));
        setCartToast(true);
        setTimeout(() => setCartToast(false), 2800);
      } else {
        alert("장바구니 담기에 실패했습니다.");
      }
    } catch (err) {
      console.error("Add to cart error:", err);
      alert("오류가 발생했습니다.");
    }
  };

  const handleAddToCart = () => {
    const selectEl = document.getElementById("pricing-options") as HTMLSelectElement;
    const pricedId = selectEl ? parseInt(selectEl.value) : 1;

    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    if (!loggedIn) {
      sessionStorage.setItem("pendingAction", "cart");
      sessionStorage.setItem("pendingCartPricedId", pricedId.toString());
      alert("로그인이 필요합니다.");
      const redirectTarget = productId === 7 ? SPECIAL_BAND_PATH : "/";
      window.location.href = `/login?redirect=${encodeURIComponent(redirectTarget)}`;
      return;
    }

    executeAddToCart(pricedId);
  };

  const promptName = (): Promise<string | null> => {
    return new Promise((resolve) => {
      nameResolverRef.current = resolve;
      setNameInput("");
      setShowNameModal(true);
    });
  };

  const handleNameModalSubmit = async () => {
    if (!nameInput.trim()) return;
    setNameSubmitting(true);
    const resolver = nameResolverRef.current;
    nameResolverRef.current = null;
    setShowNameModal(false);
    setNameSubmitting(false);
    resolver?.(nameInput.trim());
  };

  const handleNameModalCancel = () => {
    const resolver = nameResolverRef.current;
    nameResolverRef.current = null;
    setShowNameModal(false);
    resolver?.(null);
  };

  const handleInquiryClick = async () => {
    // Re-read from localStorage directly to avoid stale state
    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    if (!loggedIn) {
      sessionStorage.setItem("pendingAction", "inquiry");
      alert("로그인이 필요합니다.");
      window.location.href = '/login';
      return;
    }
    const customerId = localStorage.getItem("customerId");
    if (!customerId) {
      sessionStorage.setItem("pendingAction", "inquiry");
      alert("로그인이 필요합니다.");
      window.location.href = '/login';
      return;
    }

    try {
      const res = await fetch(`/api/customer-name?customerId=${customerId}`);
      const data = await res.json();

      if (data.success) {
        const hasName = data.name && data.name.trim() !== '';
        if (!hasName) {
          const inputName = await promptName();
          if (inputName) {
            const updateRes = await fetch("/api/customer-name", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ customerId, name: inputName })
            });
            const updateData = await updateRes.json();
            if (!updateData.success) {
              alert("이름 저장에 실패했습니다.");
            }
          }
        }
        // Name exists or was just saved — proceed with inquiry
        window.open('/inquiry', 'inquiryPopup', 'width=500,height=700,scrollbars=yes,resizable=yes');
      } else {
        alert("사용자 정보를 가져오지 못했습니다: " + data.message);
      }
    } catch (e) {
      console.error("Error in handleInquiryClick:", e);
      alert("오류가 발생했습니다. 다시 시도해주세요.");
    }
  };

  const handleBuyClick = () => {
    const loggedIn = localStorage.getItem("isLoggedIn") === "true";
    const selectEl = document.getElementById("pricing-options") as HTMLSelectElement;
    const pricedId = selectEl ? parseInt(selectEl.value) : 1;

    if (!loggedIn) {
      sessionStorage.setItem("pendingAction", "buy");
      sessionStorage.setItem("pendingBuyPricedId", pricedId.toString());
      alert("로그인이 필요합니다.");
      const redirectTarget = productId === 7 ? SPECIAL_BAND_PATH : "/";
      window.location.href = `/login?redirect=${encodeURIComponent(redirectTarget)}`;
      return;
    }

    window.location.href = `/order?source=buy&priceId=${pricedId}`;
  };

  const handleSubscribeClick = async () => {
    const customerId = localStorage.getItem("customerId") || localStorage.getItem("userId");
    if (customerId) {
      try {
        const res = await fetch(`/api/mypage/billing?userId=${customerId}`);
        const data = await res.json();
        if (data.success && data.subscribed) {
          if (confirm("이미 '정기구매'를 신청하셨습니다.\n등록된 정기구매 정보를 확인하시겠습니까?")) {
            window.location.href = "/mypage/billing";
          }
          return;
        }
      } catch (e) {
        console.error(e);
      }
    }
    const selectEl = document.getElementById("pricing-options") as HTMLSelectElement;
    const opt = selectEl ? selectEl.value : "1";
    window.location.href = `/billing?option=${opt}`;
  };

  useEffect(() => {
    const tabLinks = document.querySelectorAll(".tab-link");
    const sections = document.querySelectorAll("section[id]");

    const handleScroll = () => {
      let current = "";
      sections.forEach((section) => {
        const sectionTop = (section as HTMLElement).offsetTop;
        if (window.scrollY >= sectionTop - 150) {
          current = section.getAttribute("id") || "";
        }
      });

      tabLinks.forEach((link) => {
        link.classList.remove("text-primary", "border-primary", "border-b-2", "active");
        link.classList.add("text-on-surface-variant");
        if (link.getAttribute("href")?.substring(1) === current) {
          link.classList.add("text-primary", "border-primary", "border-b-2", "active");
          link.classList.remove("text-on-surface-variant");
        }
      });

      if (window.scrollY > 300) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };

    window.addEventListener("scroll", handleScroll);

    // Check login and order status
    const checkUserStatus = async () => {
      const loggedIn = localStorage.getItem("isLoggedIn") === "true";
      setIsLoggedIn(loggedIn);
      
      if (loggedIn) {
        const customerId = localStorage.getItem("customerId");
        if (customerId) {
          try {
            const res = await fetch(`/api/check-order?customerId=${customerId}&includeEligibility=true`);
            const data = await res.json();
            if (data.success) {
              setHasOrder(data.hasOrder);
              if (typeof data.firstPurchaseEligible === "boolean") {
                setFirstPurchaseEligible(data.firstPurchaseEligible);
              }
              if (data.rewardType) {
                setRewardType(data.rewardType);
              }
              if (typeof data.purchaseCount === "number") {
                setPurchaseCount(data.purchaseCount);
              }
            }
          } catch (err) {
            console.error("Error checking order status:", err);
          }
        }
      }
    };
    checkUserStatus().then(() => {
      const loggedIn = localStorage.getItem("isLoggedIn") === "true";
      if (loggedIn) {
        const pendingAction = sessionStorage.getItem("pendingAction");
        if (pendingAction === "inquiry" && window.innerWidth >= 1024) {
          sessionStorage.removeItem("pendingAction");
          handleInquiryClick();
        } else if (pendingAction === "cart") {
          sessionStorage.removeItem("pendingAction");
          const savedPricedId = sessionStorage.getItem("pendingCartPricedId");
          sessionStorage.removeItem("pendingCartPricedId");
          if (savedPricedId) {
            const selectEl = document.getElementById("pricing-options") as HTMLSelectElement;
            if (selectEl) selectEl.value = savedPricedId;
            executeAddToCart(parseInt(savedPricedId));
          }
        } else if (pendingAction === "buy") {
          sessionStorage.removeItem("pendingAction");
          const savedPricedId = sessionStorage.getItem("pendingBuyPricedId");
          sessionStorage.removeItem("pendingBuyPricedId");
          const pricedId = savedPricedId ? parseInt(savedPricedId) : 1;
          window.location.href = `/order?source=buy&priceId=${pricedId}`;
        }
      }
    });

    tabLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const targetId = link.getAttribute("href");
        if (targetId) {
          document.querySelector(targetId)?.scrollIntoView({
            behavior: "smooth",
          });
        }
      });
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <Header />
      
      <main className="max-w-7xl mx-auto px-md md:px-lg pb-xl mt-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl">
          <div className="lg:col-span-8 flex flex-col gap-xl">
            <ReelsSection />
            <div className="tabs-sticky bg-surface/95 backdrop-blur-sm border-b border-outline-variant/30">
              <nav className="flex gap-lg justify-start py-md overflow-x-auto whitespace-nowrap hide-scrollbar">
                <a className="text-primary border-b-2 border-primary font-label-md text-label-md tab-link active px-xs pb-1" href="#description">상세정보</a>
                <a className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md tab-link px-xs pb-1" href="#reviews">리뷰 ({reviewCount})</a>
                <a className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md tab-link px-xs pb-1" href="#qa">Q&amp;A ({qnaCount})</a>
                <button 
                  onClick={() => setShowDeliveryPopup(true)}
                  className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md px-xs pb-1 flex-shrink-0"
                >
                  배송안내
                </button>
                <button 
                  onClick={() => setShowPolicyPopup(true)}
                  className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md px-xs pb-1 flex-shrink-0"
                >
                  교환 및 반품 안내
                </button>
              </nav>
            </div>
            
            <section className="scroll-mt-32" id="description">
              {productId === 7 ? (
                <BandPriceCompareBanner />
              ) : (
                <OfficialBenefitBanner
                  onSubscribeClick={handleSubscribeClick}
                  rewardType={rewardType}
                  purchaseCount={purchaseCount}
                />
              )}
              <ProductQuickSummary />
              <div className="flex flex-col items-center">
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "716px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/5383834b5b3bfe2017b727548b002180.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "626px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/0bbd8661cf5e44d2940ad140fdd2aaa4.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "986px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/f465b3ff7828529a60443f3e9dde2565.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "856px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/057f4f7458e823c395ad01e745e258f6.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "816px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/534ce2f89d0f15a61fa916e58b868362.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "869px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/2a42c0079b8437f54c6881098b815e21.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "595px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/c69d906afdab44b0606e3311e2f2ab97.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "671px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/e5a5b736d98007bde792d0e89da50247.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "59px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/bef810e0d70e04ffe7d78e6b89293313.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "59px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/bef810e0d70e04ffe7d78e6b89293313.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "1077px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/f201d814f5f8236ac9e54f39a0a9058b.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "852px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/0dd6e8af15cd81998a9ba535ad73699f.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "655px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/a834b74d9ce275f6d9140cdc80b1e164.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "549px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/a95d8e2883844d422f564a8d70d7452d.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "233px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/19cd00cbc42a4ea9ff5011e5cc83b525.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "278px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/038cf370f04ea7be08e40cb8e4a15c4d.jpg" alt=""/>
                <img style={{display:"block", width:"100%", maxWidth:"initial"}} src="https://capofcom.mycafe24.com/l14_coordy/product/a230566da601d62335dc84022e021fcb.gif" alt=""/>
                <img style={{display:"block", width:"100%", maxWidth:"initial"}} src="https://capofcom.mycafe24.com/l14_coordy/product/a230566da601d62335dc84022e021fcb.gif" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "288px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/4ec7115da2adf4f2188ce57f9648465e.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "288px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/4ec7115da2adf4f2188ce57f9648465e.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "263px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/397b439efd4639d40d0d3a05d8ec0a79.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "855px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/14d6610c3161b57ebb902ad3914d172f.jpg" alt=""/>
                <img style={{margin:"0 auto", display: "block", maxWidth:"100%", minHeight: "602px"}} src="https://capofcom.mycafe24.com/l14_coordy/product/efa6b1b0ca55e6eb4e20794c95c8b0f5.jpg" alt=""/>
              </div>
            </section>
            
            <section className="pt-xl scroll-mt-32" id="reviews">
              <div className="flex flex-col md:flex-row justify-between items-end gap-md mb-lg">
                <div>
                  <h2 className="font-headline-lg text-headline-lg text-primary">리뷰 ({reviewCount})</h2>
                  <div className="flex items-center gap-xs mt-xs">
                    <div className="flex text-primary">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star} className="material-symbols-outlined text-lg filled">
                          {star <= averageRating ? 'star' : star - 0.5 <= averageRating ? 'star_half' : 'star_border'}
                        </span>
                      ))}
                    </div>
                    <span className="font-headline-md text-headline-md font-bold ml-xs">{averageRating.toFixed(1)}</span>
                    <span className="font-body-md text-on-surface-variant">/ 5.0</span>
                  </div>
                </div>
                <div className="flex items-center gap-sm">
                  <button onClick={() => window.location.href = '/review'} className="text-primary font-label-md text-label-md hover:underline transition-all">
                      리뷰 전체보기
                  </button>
                  <span className="text-outline-variant font-label-md text-label-md">|</span>
                  <button 
                    className={`font-label-md text-label-md transition-all ${isLoggedIn && hasOrder ? 'text-primary hover:underline' : 'text-on-surface-variant/50 cursor-not-allowed'}`}
                    disabled={!isLoggedIn || !hasOrder}
                    onClick={() => window.open('/review/write', 'writeReviewPopup', 'width=500,height=700,scrollbars=yes,resizable=yes')}
                  >
                      후기쓰기
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                {topReviews.map((review, i) => {
                  const initial = review.customer_name ? review.customer_name.charAt(0).toUpperCase() : 'U';
                  const bgClass = i === 0 ? "bg-secondary-fixed" : "bg-primary-fixed";
                  return (
                    <div key={i} className="bg-surface-container-low p-lg rounded-xl border border-outline-variant/20">
                      <div className="flex justify-between items-start mb-md">
                        <div className="flex items-center gap-sm">
                          <div className={`w-10 h-10 rounded-full ${bgClass} flex items-center justify-center text-primary font-bold`}>{initial}</div>
                          <div>
                            <p className="font-label-md text-label-md text-on-surface">{review.customer_name}</p>
                            <p className="font-caption text-caption text-on-surface-variant">{review.created_at}</p>
                          </div>
                        </div>
                        <div className="flex text-primary">
                          {[...Array(5)].map((_, starIndex) => (
                            <span key={starIndex} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: starIndex < review.rating ? "'FILL' 1" : "'FILL' 0" }}>
                              star
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="font-body-md text-body-md text-on-surface-variant whitespace-pre-wrap">{review.content}</p>
                    </div>
                  );
                })}
              </div>
            </section>
            
            <section className="pt-xl pb-xl scroll-mt-32" id="qa">
              <div className="flex justify-between items-center mb-lg">
                <h2 className="font-headline-lg text-headline-lg text-primary">Q&amp;A ({qnaCount})</h2>
                <div className="flex items-center gap-sm">
                  <button onClick={() => window.location.href = '/qna'} className="text-primary font-label-md text-label-md hover:underline transition-all">
                      Q&amp;A 전체보기
                  </button>
                  <span className="text-outline-variant font-label-md text-label-md">|</span>
                  <button 
                    className="font-label-md text-label-md transition-all text-primary hover:underline"
                    onClick={handleInquiryClick}
                  >
                      문의하기
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-sm">
                <details className="group bg-surface-container-low border border-outline-variant/30 rounded-xl overflow-hidden" open>
                  <summary className="flex justify-between items-center p-md cursor-pointer list-none hover:bg-surface-container transition-colors">
                    <div className="flex items-center gap-md">
                      <span className="bg-primary-container text-on-primary-container w-8 h-8 rounded-full flex items-center justify-center font-bold">Q</span>
                      <span className="font-body-md font-medium text-on-surface">권장 섭취량과 섭취방법을 알려주세요.</span>
                    </div>
                    <span className="material-symbols-outlined group-open:rotate-180 transition-transform">expand_more</span>
                  </summary>
                  <div className="p-md pt-0 pl-[72px]">
                    <p className="font-body-md text-on-surface-variant">A: 성인 1일 1~2회, 1회 1포씩 섭취하십시오. 잠들기 전 섭취하면 숙면에 더욱 도움이 됩니다. 15세 이하는 성인 섭취량의 절반 정도를 섭취하십시오.</p>
                  </div>
                </details>
                <details className="group bg-surface-container-low border border-outline-variant/30 rounded-xl overflow-hidden" open>
                  <summary className="flex justify-between items-center p-md cursor-pointer list-none hover:bg-surface-container transition-colors">
                    <div className="flex items-center gap-md">
                      <span className="bg-primary-container text-on-primary-container w-8 h-8 rounded-full flex items-center justify-center font-bold">Q</span>
                      <span className="font-body-md font-medium text-on-surface">보관 방법은 어떻게 되나요?</span>
                    </div>
                    <span className="material-symbols-outlined group-open:rotate-180 transition-transform">expand_more</span>
                  </summary>
                  <div className="p-md pt-0 pl-[72px]">
                    <p className="font-body-md text-on-surface-variant">A: 직사광선을 피해 습기가 적은 서늘한 곳에 보관하여 주시기 바랍니다. 개봉 후 변질될 수 있으므로 즉시 섭취하시기 바랍니다.</p>
                  </div>
                </details>
              </div>
            </section>
          </div>
          
          <div className="lg:col-span-4 relative">
            <div className="sticky-panel flex flex-col gap-sm hide-scrollbar">
              <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant flex flex-col gap-3 shadow-sm">
                <h1 className="font-headline-md text-headline-md text-on-surface leading-tight">
                  엘포틴 코디 15ml X 15포<br/>
                  <span className="font-body-md text-body-md text-on-surface-variant block mt-0.5">[발효동충하초추출물, 엘포틴유산균]</span>
                </h1>
                <div className="h-px bg-outline-variant w-full"></div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-label-md text-label-md text-on-surface-variant" htmlFor="pricing-options">옵션</label>
                    <span className="font-label-md text-label-md font-bold text-primary">무료배송</span>
                  </div>
                  <select 
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-on-surface font-body-md text-body-md focus:border-primary focus:ring-2 focus:ring-primary-container transition-all cursor-pointer appearance-none" 
                    id="pricing-options"
                    onChange={handlePriceChange}
                    defaultValue={initialValue}
                  >
                    {config.options.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                {productId === 7 ? (
                  <BandOptionDiscountPreview selectedPriceId={selectedPriceId} />
                ) : (
                  <OptionBenefitPreview
                    selectedPriceId={selectedPriceId}
                    firstPurchaseEligible={firstPurchaseEligible}
                    rewardType={rewardType}
                  />
                )}
                <div className="h-px bg-outline-variant w-full"></div>
                <div className="flex justify-between items-end">
                  <span className="font-body-md text-body-md text-on-surface-variant">총 금액</span>
                  <div className="flex items-baseline gap-2">
                    {productId === 7 && (
                      <span className="text-sm text-[#8A857C] line-through">
                        {getBandSpecialTierByPriceId(selectedPriceId).regularPrice.toLocaleString()}원
                      </span>
                    )}
                    <span className="font-headline-md text-headline-md font-bold text-on-surface" id="total-amount">{totalAmount}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button className="w-full bg-primary text-on-primary font-label-md text-label-md py-2.5 rounded-lg hover:opacity-90 active:scale-98 transition-all duration-200 shadow-sm flex items-center justify-center gap-xs font-bold" id="drawer-buy-btn" onClick={handleBuyClick}>
                    구매하기
                  </button>
                  {productId !== 7 && (
                    <button className="w-full bg-surface-container text-primary font-label-md text-label-md py-2.5 rounded-lg hover:bg-surface-container-high active:scale-98 transition-all duration-200 flex items-center justify-center gap-xs font-semibold" id="drawer-subscribe-btn" onClick={handleSubscribeClick}>
                      정기구매 (매회 {getPromoTierByPriceId(selectedPriceId).giftPoint.toLocaleString()}P 할인혜택)
                    </button>
                  )}
                  <button className="w-full bg-transparent border border-primary text-primary font-label-md text-label-md py-2.5 rounded-lg hover:bg-surface-container-low active:scale-98 transition-all duration-200 flex items-center justify-center gap-xs" id="drawer-cart-btn" onClick={handleAddToCart}>
                    장바구니
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />

      {cartToast && (
        <div className="fixed top-20 right-6 z-[9998] rounded-xl bg-[#2B231D] text-white px-4 py-3 shadow-xl border border-white/10 flex items-center gap-2.5 text-sm font-medium pointer-events-none animate-fade-in">
          <span className="material-symbols-outlined text-[20px] text-[#FFE0A3]">shopping_bag</span>
          <span>장바구니에 담았습니다. 상단 장바구니를 클릭해 확인하세요.</span>
        </div>
      )}

      <PromoBenefitPopup
        productId={productId}
        rewardType={rewardType}
        firstPurchaseEligible={firstPurchaseEligible}
        purchaseCount={purchaseCount}
        isLoggedIn={isLoggedIn}
        onSelectBenefitAction={() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
          const selectEl = document.getElementById("pricing-options") as HTMLSelectElement | null;
          selectEl?.focus();
        }}
        onSubscribeClick={handleSubscribeClick}
      />

      {/* Name Input Modal */}
      {showNameModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 99999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.5)',
          padding: '16px',
          writingMode: 'horizontal-tb',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            padding: '28px',
            width: '100%',
            maxWidth: '400px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            writingMode: 'horizontal-tb',
          }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1d1b18', lineHeight: 1.4 }}>이름을 입력해주세요</h3>
            <p style={{ margin: 0, fontSize: '14px', color: '#4b463d', lineHeight: 1.6 }}>문의하기에 사용할 이름을 입력해 주세요.</p>
            <input
              type="text"
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1.5px solid #cec5b9',
                fontSize: '16px',
                color: '#1d1b18',
                outline: 'none',
                fontFamily: 'Inter, sans-serif',
                writingMode: 'horizontal-tb',
              }}
              placeholder="이름"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleNameModalSubmit(); }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                style={{
                  padding: '10px 20px', borderRadius: '8px',
                  border: '1.5px solid #cec5b9',
                  background: 'transparent', color: '#4b463d',
                  fontSize: '14px', fontWeight: 500, cursor: 'pointer',
                }}
                onClick={handleNameModalCancel}
              >
                취소
              </button>
              <button
                style={{
                  padding: '10px 20px', borderRadius: '8px',
                  border: 'none',
                  background: nameInput.trim() && !nameSubmitting ? '#504530' : '#ccc',
                  color: '#fff',
                  fontSize: '14px', fontWeight: 500,
                  cursor: nameInput.trim() && !nameSubmitting ? 'pointer' : 'not-allowed',
                }}
                onClick={handleNameModalSubmit}
                disabled={!nameInput.trim() || nameSubmitting}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Policy Popup */}
      {showPolicyPopup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-md" onClick={() => setShowPolicyPopup(false)}>
          <div className="bg-surface rounded-xl w-full max-w-[400px] flex flex-col shadow-lg overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-md border-b border-outline-variant/30">
              <h3 className="font-headline-md text-headline-md text-on-surface font-bold">교환 및 반품 안내</h3>
              <button type="button" onClick={() => setShowPolicyPopup(false)} className="text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">close</span>
              </button>
            </div>
            <div className="p-md">
              <div className="bg-white border border-outline-variant/30 rounded-xl p-md shadow-sm text-[13px] leading-relaxed text-on-surface">
                <div className="flex mb-2"><span className="font-bold w-[70px] shrink-0">신청 방법</span><span>상품을 수령하신 날로부터 7일 이내로 홈페이지 접수</span></div>
                <div className="flex mb-2"><span className="font-bold w-[70px] shrink-0">배송 비용</span><span>교환 6,600원, 반품 3,300원</span></div>
                <div className="flex mb-4"><span className="font-bold w-[70px] shrink-0">반품 주소</span><span>경기도 성남시 중원구 갈마치로 176, 6층</span></div>
                
                <div className="font-bold mb-2">유의사항</div>
                <div className="pl-2 -indent-2">ㆍ단순 변심인 경우 수령일로부터 7일 이내까지 교환ㆍ반품이 가능합니다. (교환/반품 택배비 고객 부담)</div>
                <div className="pl-2 -indent-2 mt-1">ㆍ상품 하자, 오배송인 경우 수령일로부터 7일 이내 교환ㆍ반품이 가능합니다. (교환/반품 택배비 없음)</div>
                <div className="pl-2 -indent-2 mt-1">ㆍ제품 특성상 부주의에 의한 제품 손상 및 파손 혹은 사용 및 개봉한 경우 교환ㆍ반품이 안됩니다.</div>
              </div>
            </div>
            <div className="p-md pb-lg flex justify-center">
              <button type="button" onClick={() => setShowPolicyPopup(false)} className="bg-[#5a4d41] text-white font-label-md text-label-md px-[60px] py-3 rounded-lg hover:bg-[#4a3f35] transition-colors shadow-sm active:scale-95">
                확인
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delivery Popup */}
      {showDeliveryPopup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-md" onClick={() => setShowDeliveryPopup(false)}>
          <div className="bg-surface rounded-xl w-full max-w-[400px] flex flex-col shadow-lg overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-md border-b border-outline-variant/30">
              <h3 className="font-headline-md text-headline-md text-on-surface font-bold">배송안내</h3>
              <button type="button" onClick={() => setShowDeliveryPopup(false)} className="text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">close</span>
              </button>
            </div>
            <div className="p-md">
              <div className="bg-white border border-outline-variant/30 rounded-xl p-md shadow-sm text-[13px] leading-relaxed text-on-surface">
                <div className="flex mb-2"><span className="font-bold w-[70px] shrink-0">배송비용</span><span>무료배송</span></div>
                <div className="flex mb-2"><span className="font-bold w-[70px] shrink-0">배송기간</span><span>주말ㆍ공휴일 제외 평균 2일</span></div>
                <div className="flex"><span className="font-bold w-[70px] shrink-0">택 배 사</span><a href="https://www.lotteglogis.com/" target="_blank" rel="noreferrer" className="hover:underline hover:text-primary">롯데택배</a></div>
              </div>
            </div>
            <div className="p-md pb-lg flex justify-center">
              <button type="button" onClick={() => setShowDeliveryPopup(false)} className="bg-[#5a4d41] text-white font-label-md text-label-md px-[60px] py-3 rounded-lg hover:bg-[#4a3f35] transition-colors shadow-sm active:scale-95">
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
