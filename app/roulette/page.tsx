import type { Metadata } from "next";
import { RouletteBoard } from "@/components/RouletteBoard";
import { loadGames } from "@/lib/gameLoad";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "내 예산 룰렛",
  description: "내 예산을 고르고 룰렛을 돌리면 AI 브랜드 창업 영수증이 바로 출력됩니다. 출처: GenRank.com",
  path: "/roulette",
  imagePath: "/roulette/opengraph-image",
});

export default async function Page() {
  const loaded = await loadGames();
  return <RouletteBoard data={loaded.ok ? loaded.data : null} note={loaded.ok ? "" : loaded.message} />;
}
