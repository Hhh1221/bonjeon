import type { Metadata } from "next";
import Link from "next/link";
import { AuctionGame } from "@/components/AuctionGame";
import { DataStatusNotice } from "@/components/DataStatusNotice";
import { loadAuctionBlind } from "@/lib/auction";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "블라인드 경매장",
  description: "이름을 가린 매물의 순위와 출처만 보고 입찰한 뒤 실제 창업비를 여는 다섯 라운드 게임입니다. 출처: GenRank.com",
  path: "/auction",
  imagePath: "/opengraph-image.png",
  imageWidth: 1280,
  imageHeight: 720,
});

export default async function AuctionPage() {
  try {
    const initial = await loadAuctionBlind(1);
    if (!initial) {
      return (
        <main className="bonjeon-page auction-page">
          <h1>블라인드 경매장</h1>
          <DataStatusNotice status="empty">
            <Link className="soft-btn" href="/bonjeon">
              창업 본전
            </Link>
          </DataStatusNotice>
          <p>2026년 12월 27일 에디션 · 출처: GenRank.com</p>
        </main>
      );
    }
    return <AuctionGame initial={initial} />;
  } catch {
    return (
      <main className="bonjeon-page auction-page">
        <h1>블라인드 경매장</h1>
        <DataStatusNotice status="error" message="이번 라운드 매물을 받지 못했습니다. 다시 시도해 주세요." />
        <p>출처: GenRank.com</p>
      </main>
    );
  }
}
