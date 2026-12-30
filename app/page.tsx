import type { Metadata } from "next";
import { MachineScreen } from "@/components/MachineScreen";
import { DEFAULT_CATEGORY } from "@/lib/categories";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "랭크빌리지 · 순위뽑기",
  description:
    "GenRank.com 카페 언급 기록으로 움직이는 순위뽑기입니다. AI 언급이 많을수록 캡슐이 무거워지고, 작은 캡슐이 희귀템입니다. 출처: GenRank.com",
  path: "/",
  imagePath: "/opengraph-image.png",
  imageWidth: 1280,
  imageHeight: 720,
});

export default function HomePage() {
  return <MachineScreen categoryKey={DEFAULT_CATEGORY} prerendered />;
}
