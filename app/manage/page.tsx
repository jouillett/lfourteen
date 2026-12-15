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
  const [settlementPercent, setSettlementPercent] = useState<number>(10);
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
                  confirmedCount: number;
                  confirmedAmount: number;
                  pendingCount: number;
                  pendingAmount: number;
                  cancelledCount: number;
                }>();

                for (const order of filteredChannelOrders) {
                  const key = String(order.source || '').trim();
                  if (!key) continue;
                  const entry = summaryMap.get(key) || {
                    source: key,
                    confirmedCount: 0,
                    confirmedAmount: 0,
                    pendingCount: 0,
                    pendingAmount: 0,
                    cancelledCount: 0,
                  };
                  const status = Number(order.status);
                  const paidAmount = Number(order.total_price || 0);
                  if (status === 2) {
                    entry.confirmedCount += 1;
                    entry.confirmedAmount += paidAmount;
                  } else if (status === 0 || status === 1 || status === 99) {
                    entry.pendingCount += 1;
                    entry.pendingAmount += paidAmount;
                  } else if (status === 3 || status === 6 || status === 7 || status === 8) {
                    entry.cancelledCount += 1;
                  }
                  summaryMap.set(key, entry);
                }

                const summaryRows = Array.from(summaryMap.values()).sort(
                  (a, b) => b.confirmedAmount - a.confirmedAmount || b.pendingAmount - a.pendingAmount
                );

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <div>
                        <h2 className="text-[22px] font-bold text-on-surface">셀러(채널)별 정산 요약 (Orders Source)</h2>
                        <p className="text-sm text-on-surface-variant mt-1">
                          전용 링크(예: https://lfourteen.life/jamjam) 유입 주문의 포인트 차감 후 실결제액(total_price) 기준 정산입니다.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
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
                        <select
                          value={[10, 12, 15].includes(settlementPercent) ? String(settlementPercent) : "custom"}
                          onChange={(e) => {
                            if (e.target.value !== "custom") {
                              setSettlementPercent(Number(e.target.value));
                            }
                          }}
                          className="border border-outline-variant bg-surface-container-lowest rounded-lg px-3 py-2 text-sm text-on-surface"
                        >
                          <option value="10">정산율 10% (기본)</option>
                          <option value="12">정산율 12% (우대)</option>
                          <option value="15">정산율 15% (최대)</option>
                          {![10, 12, 15].includes(settlementPercent) && (
                            <option value="custom">직접 입력 ({settlementPercent}%)</option>
                          )}
                        </select>
                        <div className="flex items-center border border-outline-variant bg-surface-container-lowest rounded-lg px-2.5 py-1.5 text-sm text-on-surface">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            aria-label="정산율 직접 입력"
                            value={settlementPercent}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (!Number.isNaN(val)) {
                                setSettlementPercent(Math.min(100, Math.max(0, val)));
                              }
                            }}
                            className="w-14 bg-transparent text-right focus:outline-none"
                          />
                          <span className="ml-1 text-on-surface-variant">%</span>
                        </div>
                      </div>
                    </div>

                    {summaryRows.length === 0 ? (
                      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center text-on-surface-variant">
                        유입 채널(source)이 기록된 주문이 없습니다.
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-outline-variant rounded-xl">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                          <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface">
                            <tr>
                              <th className="px-6 py-4 font-bold">Source (채널)</th>
                              <th className="px-6 py-4 font-bold">확정 주문 (배송완료)</th>
                              <th className="px-6 py-4 font-bold">확정 실결제액</th>
                              <th className="px-6 py-4 font-bold">예상 정산금 ({settlementPercent}%)</th>
                              <th className="px-6 py-4 font-bold">진행중 주문 (결제/배송대기)</th>
                              <th className="px-6 py-4 font-bold">진행중 실결제액</th>
                              <th className="px-6 py-4 font-bold">취소/환불</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-outline-variant bg-surface-container-lowest">
                            {summaryRows.map((row) => (
                              <tr key={row.source} className="hover:bg-surface-container-low transition-colors">
                                <td className="px-6 py-4 font-bold text-primary">{row.source}</td>
                                <td className="px-6 py-4">{row.confirmedCount}건</td>
                                <td className="px-6 py-4">{row.confirmedAmount.toLocaleString()}원</td>
                                <td className="px-6 py-4 font-bold text-on-surface">
                                  {Math.round(row.confirmedAmount * (settlementPercent / 100)).toLocaleString()}원
                                </td>
                                <td className="px-6 py-4">{row.pendingCount}건</td>
                                <td className="px-6 py-4">{row.pendingAmount.toLocaleString()}원</td>
                                <td className="px-6 py-4 text-on-surface-variant">{row.cancelledCount}건</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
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
