import HomeView from "../components/HomeView";
import { getHomePageData } from "../lib/homeData";

export const dynamic = 'force-dynamic';

export default async function Home() {
  const data = await getHomePageData();
  return <HomeView data={data} />;
}
