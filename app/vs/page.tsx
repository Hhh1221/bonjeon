import type { Metadata } from "next";
import Link from "next/link";
import { NoteText } from "@/components/NoteText";
import { RetryButton } from "@/components/RetryButton";
import { UiText } from "@/components/UiText";
import { VsBoard } from "@/components/VsBoard";
import { BONJEON_CATEGORIES, loadBonjeonBrands } from "@/lib/bonjeon";
import { loadCatalog, within } from "@/lib/machine";
import { pageMetadata } from "@/lib/seo";
import { loadVsRound } from "@/lib/vs";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "순위 대결",
  description: "같은 카테고리의 두 브랜드 중 GenRank.com 기록으로 더 많이 언급된 곳을 맞히는 부스입니다. 출처: GenRank.com",
  path: "/vs",
  imagePath: "/vs/opengraph-image",
  imageWidth: 1200,
  imageHeight: 630,
});

export default async function VsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; left?: string; right?: string; ask?: string; seed?: string }>;
}) {
  const query = await searchParams;
  const [loaded, catalog] = await Promise.all([
    loadVsRound({
      category: query.category,
      leftId: query.left,
      rightId: query.right,
      ask: query.ask,
      seed: query.seed,
    }),
    loadCatalog(true),
  ]);

  if (!loaded.ok) {
    return (
      <main className="plain-page">
        <h1>
          <UiText k="boothVs" />
        </h1>
        <p>
          <NoteText message={loaded.message} />
        </p>
        <div className="next-actions">
          <Link className="primary-btn" href="/vs?category=places-cafes">
            <UiText k="vsBackCafe" />
          </Link>
          <Link className="soft-btn" href="/claw">
            <UiText k="backMachine" />
          </Link>
          <RetryButton />
        </div>
        <p>
          <UiText k="sourceLine" />
        </p>
      </main>
    );
  }

  // 3문제 요약에만 쓰므로 기다리지 않고 넘긴다. 늦거나 실패하면 요약에서 그 줄만 빠진다.
  const bonjeonBrands = within(
    loadBonjeonBrands(
      BONJEON_CATEGORIES.map((item) => item.key),
      loaded.data.weekStart,
    ),
    8000,
  ).then((brands) => brands || []);
  return <VsBoard initial={loaded.data} catalog={catalog.length ? catalog : loaded.data.catalog} bonjeonBrandsLater={bonjeonBrands} />;
}
