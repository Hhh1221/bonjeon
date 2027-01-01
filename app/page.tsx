import type { Metadata } from "next";
import { LocalBiasBoard } from "@/components/LocalBiasBoard";
import { loadLocalHome } from "@/lib/localBias";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "우리 동네 AI 편식 경보",
  description:
    "전국 84개 지역에서 AI가 어떤 가게만 편식해 부르는지, 실제 인용 글과 전국 프랜차이즈 비율을 바로 까봅니다. 출처: GenRank.com",
  path: "/",
  imagePath: "/opengraph-image.png",
  imageWidth: 1280,
  imageHeight: 720,
});

export default async function HomePage() {
  const home = await loadLocalHome();
  return <LocalBiasBoard regions={home.regions} initial={home.payload} initialNote={home.note} />;
}
