"use client";

import React from "react";

export default function ProductQuickSummary() {
  return (
    <div className="w-full rounded-2xl border border-[#E5DAC8] bg-white p-5 md:p-6 shadow-xs mb-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 mb-4">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#F4ECE0] px-3 py-1 text-[11px] font-bold text-[#6E5233]">
          ⚡ 3초 요약 · 한눈에 보는 엘포틴 코디
        </span>
        <h3 className="text-[18px] md:text-[21px] font-bold text-[#1D1B18] leading-snug">
          특허 엘포틴 유산균 <span className="text-[#8A4B08]">×</span> 발효동충하초 추출물
        </h3>
        <p className="text-[13px] md:text-[14px] text-[#554E45] leading-relaxed">
          따로 챙겨 드시던 두 가지 프리미엄 원료를{" "}
          <strong className="text-[#1D1B18]">하루 1포(15ml) 액상 스틱</strong>에 균형 있게 담은
          집중 데일리 루틴 제품입니다.
        </p>
      </div>

      {/* 2 Core Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl border border-[#EFE5D6] bg-[#FCF9F4] p-4 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#1D1B18]">
            <span>🧬</span>
            <span>검증된 듀얼 핵심 원료</span>
          </div>
          <ul className="text-[12.5px] md:text-[13px] text-[#4B463D] space-y-1 leading-relaxed">
            <li>
              • <strong className="text-[#1D1B18]">엘포틴 유산균(L14)</strong>: 한국 토종 발효식품 유래 특허 종균 기반 5세대 메타 바이오틱스 컨셉
            </li>
            <li>
              • <strong className="text-[#1D1B18]">발효동충하초 추출물</strong>: 20년 이상 연구·개발 노하우를 담은 프리미엄 발효 원료 배합
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#EFE5D6] bg-[#FCF9F4] p-4 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#1D1B18]">
            <span>✨</span>
            <span>이런 분께 딱 맞아요</span>
          </div>
          <ul className="text-[12.5px] md:text-[13px] text-[#4B463D] space-y-1 leading-relaxed">
            <li>• 기초 유산균을 넘어 한 단계 더 꼼꼼한 집중 케어를 원하시는 분</li>
            <li>• 활동량이 많고 지치는 일상 속 가뿐한 아침 컨디션을 챙기고 싶은 분</li>
            <li>• 물 없이 간편하게 하루 1포로 꾸준히 루틴을 이어가고 싶으신 분</li>
          </ul>
        </div>
      </div>

      {/* Compact Spec Table */}
      <div className="overflow-hidden rounded-xl border border-[#E8DEC9] bg-[#FAF6F0]">
        <dl className="divide-y divide-[#ECE3D4] text-[12px] md:text-[13px]">
          <div className="grid grid-cols-3 sm:grid-cols-4 px-3.5 py-2.5">
            <dt className="font-bold text-[#5E5446]">제품명 / 규격</dt>
            <dd className="col-span-2 sm:col-span-3 text-[#1D1B18] font-medium">
              엘포틴 코디 (15ml × 15포 / 액상 스틱 · 일반식품 액상차)
            </dd>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 px-3.5 py-2.5">
            <dt className="font-bold text-[#5E5446]">핵심 배합</dt>
            <dd className="col-span-2 sm:col-span-3 text-[#1D1B18]">
              특허 종균 엘포틴 유산균(L14) + 발효동충하초 추출물
            </dd>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 px-3.5 py-2.5">
            <dt className="font-bold text-[#5E5446]">섭취 · 보관</dt>
            <dd className="col-span-2 sm:col-span-3 text-[#1D1B18]">
              1일 1회 1포 섭취 · 직사광선을 피한 서늘한 실온 보관
            </dd>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 px-3.5 py-2.5">
            <dt className="font-bold text-[#5E5446]">배송 안내</dt>
            <dd className="col-span-2 sm:col-span-3 text-[#1D1B18]">
              전 옵션 무료배송 (롯데택배)
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
