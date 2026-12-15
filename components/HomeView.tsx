import DesktopHome from "./DesktopHome";
import MobileHome from "./MobileHome";
import HomeRedirect from "./HomeRedirect";
import ReferralTracker from "./ReferralTracker";
import { HomePageData } from "../lib/homeData";

export default function HomeView({
  data,
  source,
}: {
  data: HomePageData;
  source?: string;
}) {
  return (
    <>
      <HomeRedirect />
      <ReferralTracker source={source} />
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
        <DesktopHome
          initialReviewCount={data.reviewCount}
          averageRating={data.averageRating}
          initialQnaCount={data.qnaCount}
          topReviews={data.topReviews}
        />
      </div>
      <div className="mobile-only-view">
        <MobileHome
          initialReviewCount={data.reviewCount}
          averageRating={data.averageRating}
          initialQnaCount={data.qnaCount}
          topReviews={data.topReviews}
        />
      </div>
    </>
  );
}
