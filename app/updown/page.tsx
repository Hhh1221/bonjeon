import type { Metadata } from "next";
import { UpdownBoard } from "@/components/UpdownBoard";
import { loadGames } from "@/lib/gameLoad";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "창업비 업다운",
  description: "AI가 많이 부른 브랜드의 실제 창업비가 기준보다 비싼지 싼지 맞히는 연속 콤보 게임입니다. 출처: GenRank.com",
  path: "/updown",
  imagePath: "/updown/opengraph-image",
});

export default async function Page() {
  const loaded = await loadGames();
  return <UpdownBoard data={loaded.ok ? loaded.data : null} note={loaded.ok ? "" : loaded.message} />;
}
