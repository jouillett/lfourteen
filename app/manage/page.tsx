"use client";

import { useEffect, useState } from "react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import Link from "next/link";
import { isSessionExpired, clearUserSession } from "../../lib/session";

export default function ManagePage() {
  const [accuses, setAccuses] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [qnas, setQnas] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [channelOrders, setChannelOrders] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [firstOrderPercent, setFirstOrderPercent] = useState<number>(0);
  const [settlementPercent, setSettlementPercent] = useState<number>(10);
  const [expandedSource, setExpandedSource] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      if (isSessionExpired()) {
        clearUserSession();
        alert("1시간 동안 활동이 없어 안전을 위해 자동 로그아웃되었습니다.");
        window.location.href = "/login?redirect=/manage";
        return;
      }

      const userId = localStorage.getItem("customerId") || localStorage.getItem("userId");
      if (!userId || localStorage.getItem("isLoggedIn") !== "true") {
        alert("로그인이 필요합니다.");
        window.location.href = "/login?redirect=/manage";
        return;
      }

      try {
        const gradeRes = await fetch(`/api/customer-name?customerId=${userId}`, { cache: 'no-store' });
        const gradeData = await gradeRes.json();
        
        if (!gradeData.success || typeof gradeData.grade === 'undefined' || gradeData.grade >= 3) {
          alert("접근 권한이 없습니다.");
          window.location.href = "/";
          return;
        }

        const dataRes = await fetch('/api/manage', { cache: 'no-store' });
        const data = await dataRes.json();
        
        if (data.success) {
          setAccuses(data.accuses || []);
          setOrders(data.orders || []);
          setQnas(data.qnas || []);
          setCustomers(data.customers || []);
          setChannelOrders(data.channelOrders || []);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndFetch();
  }, []);

  const getStatusText = (status: any) => {
    switch(Number(status)) {
      case 99: return "결제대기";
      case 0: return "결제완료";
      case 1: return "배송중";
      case 2: return "배송완료";
      case 3: return "취소";
      case 4: return "교환시작";
      case 5: return "교환진행";
      case 6: return "교환완료";
      case 7: return "반품진행";
      case 8: return "반품완료";
      default: return "";
    }
  };

  const getStatusBadgeStyle = (status: any) => {
    switch(Number(status)) {
      case 99: return { background: '#fef08a', color: '#854d0e', border: '1px solid #eab308', borderRadius: '6px', padding: '2px 8px', fontWeight: 700, fontSize: '12px' };
      case 0: return { background: '#dcfce7', color: '#166534', border: '1px solid #16a34a', borderRadius: '6px', padding: '2px 8px', fontWeight: 600, fontSize: '12px' };
      default: return { background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '2px 8px', fontWeight: 600, fontSize: '12px' };
    }
  };

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '-';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
  };

  return (
    <div className="bg-background text-on-background antialiased min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto w-full pt-6 md:pt-16 px-4 md:px-16 pb-24 space-y-12">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <h1 className="text-[28px] font-bold text-on-surface">관리자 페이지</h1>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                try {
                  const res = await fetch('/api/cron/check-delivery');
                  const data = await res.json();
                  alert('Check Delivery 실행 결과:\n' + JSON.stringify(data, null, 2));
                  window.location.reload();
                } catch (e: any) {
                  alert('실행 실패: ' + e.message);
                }
              }}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-bold shadow hover:bg-primary/90 transition-colors"
            >
              Run Check Delivery
            </button>
            <button
              onClick={async () => {
                try {
                  const userId = localStorage.getItem("customerId") || localStorage.getItem("userId");
                  const res = await fetch('/api/manage/check-virtual-accounts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ customerId: userId }),
                  });
                  const data = await res.json();
                  alert('Check Virtual Accounts 실행 결과:\n' + JSON.stringify(data, null, 2));
                  if (data.success && (data.confirmed > 0 || data.expired > 0)) {
                    window.location.reload();
                  }
                } catch (e: any) {
                  alert('실행 실패: ' + e.message);
                }
              }}
              className="px-4 py-2 bg-[#f97316] text-white rounded-lg text-sm font-bold shadow hover:bg-[#ea580c] transition-colors"
            >
              Run Check Virtual Accounts
            </button>
          </div>
        </div>
        
        {loading ? (
          <p>로딩중...</p>
        ) : (
          <>
            <section>
              <h2 className="text-[22px] font-bold text-on-surface mb-6">신고 내역 (Accuse Table)</h2>
              {accuses.length === 0 ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center text-on-surface-variant">
                  신고 내역이 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto border border-outline-variant rounded-xl">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface">
                      <tr>
                        <th className="px-6 py-4 font-bold">ID</th>
                        <th className="px-6 py-4 font-bold">Review ID</th>
                        <th className="px-6 py-4 font-bold">Content</th>
                        <th className="px-6 py-4 font-bold">written_at</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                      {accuses.map(accuse => (
                        <tr 
                          key={accuse.id} 
                          className="hover:bg-surface-container-low transition-colors cursor-pointer"
                          onClick={() => window.location.href = `/review?id=${accuse.review_id}`}
                        >
                          <td className="px-6 py-4">{accuse.id}</td>
                          <td className="px-6 py-4 text-primary hover:underline">{accuse.review_id}</td>
                          <td className="px-6 py-4 whitespace-normal min-w-[300px]">{accuse.content}</td>
                          <td className="px-6 py-4">{formatDate(accuse.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-[22px] font-bold text-on-surface">결제대기, 결제완료, 교환/반품 진행중 (Orders: Status 99, 0, 4, 5, 7)</h2>
                <button
                  onClick={() => {
                    window.location.href = '/api/manage/export-orders';
                  }}
                  className="px-6 py-2 border-2 border-primary text-primary font-bold rounded-md hover:bg-surface-container-low transition-colors"
                >
                  주문 저장
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center text-on-surface-variant">
                  진행중인 교환/반품 건이 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto border border-outline-variant rounded-xl">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface">
                      <tr>
                        <th className="px-6 py-4 font-bold">Order ID</th>
                        <th className="px-6 py-4 font-bold">Customer ID</th>
                        <th className="px-6 py-4 font-bold">Order Name</th>
                        <th className="px-6 py-4 font-bold">Source</th>
                        <th className="px-6 py-4 font-bold">Status</th>
                        <th className="px-6 py-4 font-bold">Total Price</th>
                        <th className="px-6 py-4 font-bold">written_at</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                      {orders.map(order => (
                        <tr 
                          key={order.id} 
                          className="hover:bg-surface-container-low transition-colors cursor-pointer"
                          onClick={() => window.location.href = `/anorder?id=${order.id}`}
                        >
                          <td className="px-6 py-4 text-primary hover:underline">
                            {order.order_number || order.id}
                          </td>
                          <td className="px-6 py-4">{order.customer_id}</td>
                          <td className="px-6 py-4">{order.order_name || '-'}</td>
                          <td className="px-6 py-4">{order.source || '-'}</td>
                          <td className="px-6 py-4">
                            <span style={getStatusBadgeStyle(order.status)}>{getStatusText(order.status)}</span>
                          </td>
                          <td className="px-6 py-4">{order.total_price ? order.total_price.toLocaleString() : '0'}원</td>
                          <td className="px-6 py-4">{formatDate(order.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <h2 className="text-[22px] font-bold text-on-surface mb-6">답변 대기중인 문의 (QnA: is_answer=0)</h2>
              {qnas.length === 0 ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center text-on-surface-variant">
                  답변 대기중인 문의가 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto border border-outline-variant rounded-xl">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface">
                      <tr>
                        <th className="px-6 py-4 font-bold">Source</th>
                        <th className="px-6 py-4 font-bold">ID</th>
                        <th className="px-6 py-4 font-bold">Customer ID</th>
                        <th className="px-6 py-4 font-bold">Content</th>
                        <th className="px-6 py-4 font-bold">written_at</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                      {qnas.map(qna => (
                        <tr 
                          key={`${qna.source_table}-${qna.id}`} 
                          className="hover:bg-surface-container-low transition-colors cursor-pointer"
                          onClick={() => window.location.href = `/answer?id=${qna.id}&type=${qna.source_table}`}
                        >
                          <td className="px-6 py-4">{qna.source_table}</td>
                          <td className="px-6 py-4 text-primary hover:underline">{qna.id}</td>
                          <td className="px-6 py-4">{qna.customer_id}</td>
                          <td className="px-6 py-4 whitespace-normal min-w-[300px]">{qna.content}</td>
                          <td className="px-6 py-4">{formatDate(qna.written_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <h2 className="text-[22px] font-bold text-on-surface mb-6">고객 정보 (Customers Table)</h2>
              {customers.length === 0 ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center text-on-surface-variant">
                  고객 정보가 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto border border-outline-variant rounded-xl">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface">
                      <tr>
                        <th className="px-6 py-4 font-bold">Name</th>
                        <th className="px-6 py-4 font-bold">Grade</th>
                        <th className="px-6 py-4 font-bold">Source</th>
                        <th className="px-6 py-4 font-bold">Mobile</th>
                        <th className="px-6 py-4 font-bold">Created At</th>
                        <th className="px-6 py-4 font-bold">Total Spent</th>
                        <th className="px-6 py-4 font-bold">Order Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                      {customers.map(customer => (
                        <tr 
                          key={customer.id} 
                          className="hover:bg-surface-container-low transition-colors cursor-pointer"
                          onClick={() => window.location.href = `/manage/person?id=${customer.id}`}
                        >
                          <td className="px-6 py-4">{customer.name}</td>
                          <td className="px-6 py-4">{customer.grade}</td>
                          <td className="px-6 py-4">
                            {customer.source ? (
                              <span className="inline-flex items-center rounded-md bg-primary-container/60 px-2 py-0.5 text-xs font-semibold text-primary">
                                {customer.source}
                              </span>
                            ) : (
                              <span className="text-on-surface-variant">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4">{customer.mobile}</td>
                          <td className="px-6 py-4">{formatDate(customer.created_at)}</td>
                          <td className="px-6 py-4">{customer.total_spent ? Number(customer.total_spent).toLocaleString() : '0'}원</td>
                          <td className="px-6 py-4">{customer.order_count || '0'}건</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              {(() => {
                const months = Array.from(
                  new Set(
                    channelOrders
                      .map((o) => String(o.created_at_str || '').slice(0, 7))
                      .filter((m) => /^\d{4}-\d{2}$/.test(m))
                  )
                ).sort((a, b) => b.localeCompare(a));

                const filteredChannelOrders = selectedMonth === 'all'
                  ? channelOrders
                  : channelOrders.filter((o) => String(o.created_at_str || '').startsWith(selectedMonth));

                const summaryMap = new Map<string, {
                  source: string;
                  firstConfirmedCount: number;
                  firstConfirmedAmount: number;
                  repeatConfirmedCount: number;
                  repeatConfirmedAmount: number;
                  confirmedCount: number;
                  confirmedAmount: number;
                  firstPendingCount: number;
                  repeatPendingCount: number;
                  pendingCount: number;
                  pendingAmount: number;
                  cancelledCount: number;
                  orders: any[];
                }>();

                for (const order of filteredChannelOrders) {
                  const key = String(order.source || '').trim();
                  if (!key) continue;
                  const entry = summaryMap.get(key) || {
                    source: key,
                    firstConfirmedCount: 0,
                    firstConfirmedAmount: 0,
                    repeatConfirmedCount: 0,
                    repeatConfirmedAmount: 0,
                    confirmedCount: 0,
                    confirmedAmount: 0,
                    firstPendingCount: 0,
                    repeatPendingCount: 0,
                    pendingCount: 0,
                    pendingAmount: 0,
                    cancelledCount: 0,
                    orders: [],
                  };
                  const status = Number(order.status);
                  const paidAmount = Number(order.total_price || 0);
                  const seq = Number(order.valid_order_seq || 0);
                  const isSpecialPrice = Number(order.is_special_band_price) === 1;
                  const isFirstPhase = isSpecialPrice || seq <= 1;

                  if (status === 2) {
                    entry.confirmedCount += 1;
                    entry.confirmedAmount += paidAmount;
                    if (isFirstPhase) {
                      entry.firstConfirmedCount += 1;
                      entry.firstConfirmedAmount += paidAmount;
                    } else {
                      entry.repeatConfirmedCount += 1;
                      entry.repeatConfirmedAmount += paidAmount;
                    }
                  } else if (status === 0 || status === 1 || status === 99) {
                    entry.pendingCount += 1;
                    entry.pendingAmount += paidAmount;
                    if (isFirstPhase) {
                      entry.firstPendingCount += 1;
                    } else {
                      entry.repeatPendingCount += 1;
                    }
                  } else if (status === 3 || status === 6 || status === 7 || status === 8) {
                    entry.cancelledCount += 1;
                  }
                  entry.orders.push({ ...order, isFirstPhase, seq });
                  summaryMap.set(key, entry);
                }

                const summaryRows = Array.from(summaryMap.values()).sort(
                  (a, b) => b.confirmedAmount - a.confirmedAmount || b.pendingAmount - a.pendingAmount
                );

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <div>
                        <h2 className="text-[22px] font-bold text-on-surface">셀러(채널)별 정산 요약 (1회차 특가 / 2회차+ 재구매 분리 집계)</h2>
                        <p className="text-sm text-on-surface-variant mt-1">
                          유입 채널 회원의 첫 구매(1회차·특가)와 이후 일반몰 재구매(2회차+) 실결제액을 구분하여 투명하게 집계합니다.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(e.target.value)}
                          className="border border-outline-variant bg-surface-container-lowest rounded-lg px-3 py-2 text-sm text-on-surface"
                        >
                          <option value="all">전체 기간</option>
                          {months.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1.5 border border-outline-variant bg-surface-container-lowest rounded-lg px-3 py-1.5 text-sm text-on-surface">
                          <span className="text-xs text-on-surface-variant font-medium">1회차(특가)</span>
                          <select
                            value={[0, 3, 5, 10].includes(firstOrderPercent) ? String(firstOrderPercent) : "custom"}
                            onChange={(e) => {
                              if (e.target.value !== "custom") {
                                setFirstOrderPercent(Number(e.target.value));
                              }
                            }}
                            className="bg-transparent text-sm font-medium focus:outline-none"
                          >
                            <option value="0">0% (제외)</option>
                            <option value="3">3%</option>
                            <option value="5">5%</option>
                            <option value="10">10%</option>
                            {![0, 3, 5, 10].includes(firstOrderPercent) && (
                              <option value="custom">직접 ({firstOrderPercent}%)</option>
                            )}
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            aria-label="1회차 정산율 직접 입력"
                            value={firstOrderPercent}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (!Number.isNaN(val)) {
                                setFirstOrderPercent(Math.min(100, Math.max(0, val)));
                              }
                            }}
                            className="w-11 bg-transparent text-right border-l border-outline-variant pl-1 focus:outline-none"
                          />
                          <span className="text-xs text-on-surface-variant">%</span>
                        </div>
                        <div className="flex items-center gap-1.5 border border-outline-variant bg-surface-container-lowest rounded-lg px-3 py-1.5 text-sm text-on-surface">
                          <span className="text-xs text-on-surface-variant font-medium">2회차+(재구매)</span>
                          <select
                            value={[10, 12, 15].includes(settlementPercent) ? String(settlementPercent) : "custom"}
                            onChange={(e) => {
                              if (e.target.value !== "custom") {
                                setSettlementPercent(Number(e.target.value));
                              }
                            }}
                            className="bg-transparent text-sm font-medium focus:outline-none"
                          >
                            <option value="10">10% (기본)</option>
                            <option value="12">12% (우대)</option>
                            <option value="15">15% (최대)</option>
                            {![10, 12, 15].includes(settlementPercent) && (
                              <option value="custom">직접 ({settlementPercent}%)</option>
                            )}
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            aria-label="재구매 정산율 직접 입력"
                            value={settlementPercent}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (!Number.isNaN(val)) {
                                setSettlementPercent(Math.min(100, Math.max(0, val)));
                              }
                            }}
                            className="w-11 bg-transparent text-right border-l border-outline-variant pl-1 focus:outline-none"
                          />
                          <span className="text-xs text-on-surface-variant">%</span>
                        </div>
                      </div>
                    </div>

                    {summaryRows.length === 0 ? (
                      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center text-on-surface-variant">
                        유입 채널(source)이 기록된 주문이 없습니다.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        <div className="overflow-x-auto border border-outline-variant rounded-xl">
                          <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface">
                              <tr>
                                <th className="px-5 py-4 font-bold">Source (채널)</th>
                                <th className="px-5 py-4 font-bold">1회차(특가) 확정</th>
                                <th className="px-5 py-4 font-bold text-[#8A4B08]">2회차+(재구매) 확정</th>
                                <th className="px-5 py-4 font-bold">총 확정 실결제액</th>
                                <th className="px-5 py-4 font-bold">예상 정산금 ({firstOrderPercent}% / {settlementPercent}%)</th>
                                <th className="px-5 py-4 font-bold">진행중 (1회/재구매)</th>
                                <th className="px-5 py-4 font-bold">취소/환불</th>
                                <th className="px-5 py-4 font-bold text-right">내역</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                              {summaryRows.map((row) => {
                                const firstPayout = Math.round(row.firstConfirmedAmount * (firstOrderPercent / 100));
                                const repeatPayout = Math.round(row.repeatConfirmedAmount * (settlementPercent / 100));
                                const totalPayout = firstPayout + repeatPayout;
                                const isExpanded = expandedSource === row.source;
                                return (
                                  <tr key={row.source} className="hover:bg-surface-container-low transition-colors">
                                    <td className="px-5 py-4 font-bold text-primary">{row.source}</td>
                                    <td className="px-5 py-4">
                                      <div className="font-medium text-on-surface">{row.firstConfirmedAmount.toLocaleString()}원</div>
                                      <div className="text-xs text-on-surface-variant">{row.firstConfirmedCount}건</div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div className="font-bold text-[#8A4B08]">{row.repeatConfirmedAmount.toLocaleString()}원</div>
                                      <div className="text-xs text-on-surface-variant">{row.repeatConfirmedCount}건</div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div className="font-semibold text-on-surface">{row.confirmedAmount.toLocaleString()}원</div>
                                      <div className="text-xs text-on-surface-variant">총 {row.confirmedCount}건</div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div className="font-bold text-on-surface">{totalPayout.toLocaleString()}원</div>
                                      <div className="text-xs text-on-surface-variant">
                                        1회 {firstPayout.toLocaleString()} + 재구매 {repeatPayout.toLocaleString()}
                                      </div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div className="font-medium">{row.pendingAmount.toLocaleString()}원</div>
                                      <div className="text-xs text-on-surface-variant">
                                        1회 {row.firstPendingCount}건 · 재구매 {row.repeatPendingCount}건
                                      </div>
                                    </td>
                                    <td className="px-5 py-4 text-on-surface-variant">{row.cancelledCount}건</td>
                                    <td className="px-5 py-4 text-right">
                                      <button
                                        type="button"
                                        onClick={() => setExpandedSource(isExpanded ? null : row.source)}
                                        className="px-3 py-1 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                                      >
                                        {isExpanded ? "접기" : `상세 (${row.orders.length})`}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {expandedSource && (() => {
                          const target = summaryRows.find((r) => r.source === expandedSource);
                          if (!target) return null;
                          return (
                            <div className="border border-outline-variant rounded-xl bg-surface-container-lowest p-4">
                              <div className="flex items-center justify-between mb-3">
                                <h3 className="font-bold text-base text-on-surface">
                                  [{target.source}] 채널 주문 상세 내역 ({target.orders.length}건)
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => setExpandedSource(null)}
                                  className="text-xs text-on-surface-variant hover:text-on-surface underline cursor-pointer"
                                >
                                  닫기
                                </button>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs whitespace-nowrap">
                                  <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
                                    <tr>
                                      <th className="px-4 py-2.5 font-bold">주문일시</th>
                                      <th className="px-4 py-2.5 font-bold">주문번호</th>
                                      <th className="px-4 py-2.5 font-bold">주문자</th>
                                      <th className="px-4 py-2.5 font-bold">구분</th>
                                      <th className="px-4 py-2.5 font-bold">상품명</th>
                                      <th className="px-4 py-2.5 font-bold">실결제액</th>
                                      <th className="px-4 py-2.5 font-bold">상태</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-outline-variant/60">
                                    {target.orders.map((ord) => (
                                      <tr key={ord.id} className="hover:bg-surface-container-low/50">
                                        <td className="px-4 py-2.5">{ord.created_at_str}</td>
                                        <td className="px-4 py-2.5 font-mono">{ord.order_number}</td>
                                        <td className="px-4 py-2.5">{ord.customer_name || '-'}</td>
                                        <td className="px-4 py-2.5">
                                          {Number(ord.status) === 3 || Number(ord.status) === 8 ? (
                                            <span className="inline-flex rounded bg-surface-container px-2 py-0.5 font-semibold text-on-surface-variant">
                                              취소/환불
                                            </span>
                                          ) : ord.isFirstPhase ? (
                                            <span className="inline-flex rounded bg-surface-container-high px-2 py-0.5 font-semibold text-on-surface">
                                              1회차 (특가·첫구매)
                                            </span>
                                          ) : (
                                            <span className="inline-flex rounded bg-[#FEF3C7] px-2 py-0.5 font-bold text-[#8A4B08]">
                                              {ord.seq}회차 (재구매)
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-4 py-2.5">{ord.order_name}</td>
                                        <td className="px-4 py-2.5 font-semibold">{Number(ord.total_price || 0).toLocaleString()}원</td>
                                        <td className="px-4 py-2.5">{getStatusText(ord.status)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </>
                );
              })()}
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
