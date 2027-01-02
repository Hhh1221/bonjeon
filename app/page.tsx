import type { Metadata } from "next";
import { DataStatusNotice } from "@/components/DataStatusNotice";
import { GeoGuessrGame } from "@/components/GeoGuessrGame";
import { kstDateSeed, loadGeoRound } from "@/lib/geoguessr";
import { publicPins } from "@/lib/regionGeo";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "AI 지오게서",
  description:
    "풍경 사진과 단서를 보고 지도 위 네 동네 중 하나를 고르는 다섯 라운드 게임입니다. 출처: GenRank.com",
  path: "/",
  imagePath: "/opengraph-image.png",
  imageWidth: 1280,
  imageHeight: 720,
});

export default async function HomePage() {
  try {
    const dailySeed = kstDateSeed();
    const initial = await loadGeoRound({ round: 1, seed: dailySeed });
    return <GeoGuessrGame initial={initial} pins={publicPins()} dailySeed={dailySeed} />;
  } catch {
    return (
      <main className="bonjeon-page geo-page">
        <h1>AI 지오게서</h1>
        <DataStatusNotice status="error" message="이번 라운드 기록을 받지 못했습니다. 다시 시도해 주세요." />
        <p>출처: GenRank.com</p>
      </main>
    );
  }
}
