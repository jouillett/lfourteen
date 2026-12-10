import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-surface-container-highest mt-xl w-full">
      <div className="w-[90%] mx-auto pt-8 pb-32 md:pb-8 flex flex-col md:flex-row items-start justify-between border-t border-outline-variant gap-md">
        <div className="flex flex-col gap-xs font-caption text-caption text-on-surface-variant text-left">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
            <span>상호 더기쁜하루</span>
            <span className="opacity-50">|</span>
            <span>대표 한영란</span>
            <span className="opacity-50">|</span>
            <Link href="/privacy" className="font-bold text-primary hover:underline underline-offset-4">
              개인정보처리방침
            </Link>
          </div>
          <span>문의전화 010-2115-2249 <span className="mx-1 opacity-50">|</span> 주소 경기도 광명시 철산로 57 1310동 902호(철산동, 주공아파트)</span>
          <span>은행 3333391123421 카카오뱅크 (예금주: 한영란)</span>
          <span>사업자등록번호 227-50-01180</span>
          <span>통신판매업 신고번호 2026-경기광명-1163</span>
        </div>
        <div className="font-body-md text-body-md text-on-surface-variant self-start">© 2026 L14 Cordy. All rights reserved.</div>
      </div>
    </footer>
  );
}
