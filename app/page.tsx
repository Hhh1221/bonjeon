import type { Metadata } from "next";
import { MachineScreen } from "@/components/MachineScreen";
import { DEFAULT_CATEGORY } from "@/lib/categories";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "순위뽑기 — AI가 많이 부를수록 무거워서 미끄러집니다",
  description:
    "GenRank.com 카페 언급 기록으로 움직이는 레트로 인형뽑기. 인기 브랜드는 무거워 미끄러지고 작은 인형이 희귀템입니다. 출처: GenRank.com",
  path: "/",
  imagePath: "/opengraph-image",
});

export default function HomePage() {
  return <MachineScreen categoryKey={DEFAULT_CATEGORY} />;
}
