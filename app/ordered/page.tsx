"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

const getDateKST = (offsetDays = 0) => {
  const kst = new Date(Date.now() + (9 * 60 * 60 + offsetDays * 24 * 60 * 60) * 1000);
  return kst.toISOString().slice(0, 10);
};

export default function OrderedPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setStartDate(getDateKST(-1));
    setEndDate(getDateKST(0));
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/ordered/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || '업로드 성공');
        window.location.reload();
      } else {
        alert('업로드 실패: ' + data.message);
      }
    } catch (err) {
      console.error(err);
      alert('업로드 중 오류 발생');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  useEffect(() => {
    if (!startDate || !endDate) return;

    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ startDate, endDate });
    fetch(`/api/ordered?${params.toString()}`, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (!cancelled && data.success && data.orders) {
          setOrders(data.orders);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [startDate, endDate]);

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val && endDate && val > endDate) {
      setEndDate(val);
    }
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    if (val && startDate && val < startDate) {
      setStartDate(val);
    }
  };

  const handleResetYesterdayToToday = () => {
    setStartDate(getDateKST(-1));
    setEndDate(getDateKST(0));
  };

  const handleResetToday = () => {
    const today = getDateKST(0);
    setStartDate(today);
    setEndDate(today);
  };

  const handleExportExcel = () => {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    const query = params.toString();
    window.open(`/api/ordered/export${query ? `?${query}` : ''}`, '_blank');
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    // dateString is "2026-09-21 12:43:23"
    const parts = dateString.split(' ');
    const dateParts = parts[0].split('-');
    const timeParts = parts[1].split(':');
    let hour = parseInt(timeParts[0]);
    const ampm = hour >= 12 ? '오후' : '오전';
    if (hour > 12) hour -= 12;
    if (hour === 0) hour = 12;
    return `${dateParts[0]}. ${parseInt(dateParts[1])}. ${parseInt(dateParts[2])}. ${ampm} ${hour}:${timeParts[1]}:${timeParts[2]}`;
  };

  const totalPriceSum = orders.reduce((acc, cur) => acc + (Number(cur.total_price) || 0), 0);

  return (
    <div className="bg-background text-on-background antialiased min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 w-full pt-12 pb-24 px-4 max-w-5xl mx-auto">
        <h1 className="text-[28px] font-bold text-on-surface text-center mb-8">주문 정보</h1>

        <div className="mb-6 flex flex-wrap items-center justify-center gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl px-5 py-4 shadow-sm">
          <div className="flex items-center gap-2">
            <label htmlFor="startDate" className="text-sm font-bold text-on-surface whitespace-nowrap">시작날짜</label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="px-3 py-1.5 text-sm border border-outline-variant rounded-md bg-background text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <span className="text-base font-bold text-on-surface-variant">~</span>
          <div className="flex items-center gap-2">
            <label htmlFor="endDate" className="text-sm font-bold text-on-surface whitespace-nowrap">종료날짜</label>
            <input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="px-3 py-1.5 text-sm border border-outline-variant rounded-md bg-background text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetYesterdayToToday}
              className="px-3 py-1.5 text-sm font-bold border border-outline-variant rounded-md bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap"
            >
              어제~오늘
            </button>
            <button
              type="button"
              onClick={handleResetToday}
              className="px-3 py-1.5 text-sm font-bold border border-outline-variant rounded-md bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap"
            >
              오늘
            </button>
          </div>
        </div>
        
        {loading ? (
          <div className="text-center py-24">로딩중...</div>
        ) : (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
            <table className="min-w-full divide-y divide-outline-variant text-sm text-left">
              <thead className="bg-surface-container-low text-on-surface font-bold text-center whitespace-nowrap">
                <tr>
                  <th scope="col" className="px-4 sm:px-6 py-4">제품</th>
                  <th scope="col" className="px-4 sm:px-6 py-4">갯수</th>
                  <th scope="col" className="px-4 sm:px-6 py-4">가격</th>
                  <th scope="col" className="px-4 sm:px-6 py-4">주문 일시</th>
                  <th scope="col" className="px-4 sm:px-6 py-4">송장번호</th>
                  <th scope="col" className="px-4 sm:px-6 py-4">성명</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-center">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant">
                      선택한 기간에 결제 완료된 주문이 없습니다.
                    </td>
                  </tr>
                ) : (
                  orders.map((order, idx) => (
                    <tr key={idx} className="hover:bg-surface-container-low transition-colors cursor-pointer" onClick={() => window.location.href = `/bycompany?id=${order.order_id}`}>
                      <td className="px-4 sm:px-6 py-4">{order.product_name}</td>
                      <td className="px-4 sm:px-6 py-4">{order.total_qty}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">{Number(order.total_price).toLocaleString()}원</td>
                      <td className="px-4 sm:px-6 py-4">{formatDate(order.created_at_str)}</td>
                      <td className="px-4 sm:px-6 py-4">{order.shipment ? order.shipment.replace('|', ' ') : "-"}</td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">{order.customer_name}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            
            <div className="p-6 flex flex-col sm:flex-row justify-between items-end sm:items-center gap-4 text-lg font-bold text-on-surface">
              <div className="flex flex-wrap gap-2 order-2 sm:order-1">
                <button
                  onClick={handleExportExcel}
                  disabled={orders.length === 0}
                  className="px-4 sm:px-6 py-2 bg-primary text-on-primary text-sm sm:text-base font-bold rounded-md hover:bg-primary-fixed-dim transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  저장 (엑셀 다운로드)
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="px-4 sm:px-6 py-2 bg-[#423C32] text-white text-sm sm:text-base font-bold rounded-md hover:bg-[#2e2a22] transition-colors shadow-sm whitespace-nowrap">송장번호 업로드</button>
                <input type="file" accept=".xlsx, .xls" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
              </div>
              <span className="order-1 sm:order-2">
              총 합계금액은 {totalPriceSum.toLocaleString()}원입니다.</span>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
