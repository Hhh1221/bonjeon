import type { Metadata } from "next";
import Link from "next/link";
import { DataStatusNotice } from "@/components/DataStatusNotice";
import { MarbleGame } from "@/components/MarbleGame";
import { loadMarbleBoard } from "@/lib/marble";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "AI 부루마블",
  description: "주사위를 굴려 동네에 도착하면 가게, 집값, 창업 기록을 보고 땅을 고르는 게임입니다. 출처: GenRank.com",
  path: "/marble",
  imagePath: "/opengraph-image.png",
  imageWidth: 1280,
  imageHeight: 720,
});

export default async function MarblePage() {
  try {
    const board = await loadMarbleBoard();
    if (!board.startTown) {
      return (
        <main className="bonjeon-page marble-page">
          <h1>AI 부루마블</h1>
          <DataStatusNotice status="empty">
            <Link className="soft-btn" href="/">
              AI 지오게서
            </Link>
          </DataStatusNotice>
          <p>2026년 12월 27일 에디션 · 출처: GenRank.com</p>
        </main>
      );
    }
    return <MarbleGame board={board} />;
  } catch {
    return (
      <main className="bonjeon-page marble-page">
        <h1>AI 부루마블</h1>
        <DataStatusNotice status="error" message="보드 기록을 받지 못했습니다. 다시 시도해 주세요." />
        <p>출처: GenRank.com</p>
      </main>
    );
  }
}
