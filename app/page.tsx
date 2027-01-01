import type { Metadata } from "next";
import { LocalBiasBoard } from "@/components/LocalBiasBoard";
import { loadLocalHome } from "@/lib/localBias";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "AI가 미는 우리 동네 가게",
  description:
    "전국 84개 지역에서 AI가 자주 부르는 동네 가게와 실제 인용 글, 전국 프랜차이즈 비율을 바로 확인하세요.",
  path: "/",
  imagePath: "/opengraph-image.png",
  imageWidth: 1280,
  imageHeight: 720,
});

export default async function HomePage() {
  const home = await loadLocalHome();
  return <LocalBiasBoard regions={home.regions} initial={home.payload} initialNote={home.note} />;
}
