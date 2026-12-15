import { notFound } from "next/navigation";
import HomeView from "../../components/HomeView";
import { getHomePageData } from "../../lib/homeData";
import { normalizeOrderSource } from "../../lib/orderSource";

export const dynamic = "force-dynamic";

export default async function SourceHomePage({
  params,
}: {
  params: Promise<{ source: string }>;
}) {
  const { source: rawSource } = await params;
  const source = normalizeOrderSource(rawSource);

  if (!source) {
    notFound();
  }

  const data = await getHomePageData();
  return <HomeView data={data} source={source} />;
}
