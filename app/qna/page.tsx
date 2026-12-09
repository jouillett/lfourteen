import React from "react";
import DesktopQnaList from "../../components/DesktopQnaList";
import MobileQnaList from "../../components/MobileQnaList";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

export const metadata = {
  title: "더기쁜하루 - Q&A Board"
};

export default function QnaPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header />
      <div className="flex-1 max-w-7xl mx-auto w-full">
        <>
          <style>{`
            @media (min-width: 768px) {
              .desktop-only-view { display: block !important; }
              .mobile-only-view { display: none !important; }
            }
            @media (max-width: 767px) {
              .desktop-only-view { display: none !important; }
              .mobile-only-view { display: block !important; }
            }
          `}</style>
          <div className="desktop-only-view">
            <DesktopQnaList />
          </div>
          <div className="mobile-only-view">
            <MobileQnaList />
          </div>
        </>
      </div>
      <Footer />
    </div>
  );
}
