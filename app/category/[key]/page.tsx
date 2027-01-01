import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RetryButton } from "@/components/RetryButton";
import { isCategoryKey, isRegulatedCategory } from "@/lib/categories";
import { formatEditionKo } from "@/lib/dates";
import { getCategories, getRankings, latestCompletedWeekStart } from "@/lib/genrank";
import { pageMetadata } from "@/lib/seo";
import { GenrankOut } from "@/components/GenrankOut";
import { brandPath, GENRANK_LINK, genrankBrandUrl, genrankCategoryUrl, machinePath } from "@/lib/urls";

export const revalidate = 3600;

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const listed = await getCategories();
  const found = listed.ok ? listed.data.categories.find((item) => item.key === key) : null;
  const name = found?.name_ko || found?.name_en || key;
  return pageMetadata({
    title: `${name} AI 언급 순위`,
    description: `${name}에서 GenRank.com이 이번 주 부른 브랜드 순위입니다. 출처: GenRank.com`,
    path: `/category/${encodeURIComponent(key)}`,
    imagePath: `/category/${encodeURIComponent(key)}/opengraph-image`,
  });
}

export default async function CategoryPage({ params }: Props) {
  const { key } = await params;
  if (!isCategoryKey(key)) notFound();
  const [listedResult, latestResult] = await Promise.allSettled([getCategories(), latestCompletedWeekStart()]);
  const listed = listedResult.status === "fulfilled" ? listedResult.value : { ok: false as const };
  const found = listed.ok ? listed.data.categories.find((item) => item.key === key) : null;
  if (found && isRegulatedCategory(found)) notFound();
  const latest =
    latestResult.status === "fulfilled"
      ? latestResult.value
      : { ok: false as const, message: "측정 주를 확인하지 못했습니다." };
  if (!latest.ok) {
    return (
      <main className="plain-page">
        <h1>카테고리 순위</h1>
        <p>{latest.message}</p>
        <div className="next-actions">
          <Link className="primary-btn" href="/claw">
            순위뽑기로 돌아가기
          </Link>
          <RetryButton />
        </div>
      </main>
    );
  }
  const rankings = await getRankings(key, latest.data, 20);
  if (!rankings.ok) {
    return (
      <main className="plain-page">
        <h1>{found?.name_ko || key}</h1>
        <p>{rankings.message}</p>
        <div className="next-actions">
          <Link className="primary-btn" href="/claw">
            순위뽑기로 돌아가기
          </Link>
          <RetryButton />
        </div>
      </main>
    );
  }
  const name = rankings.data.category.name_ko || rankings.data.category.name_en || key;
  return (
    <main className="plain-page">
      <p>순위뽑기</p>
      <h1>
        {name}
        <GenrankOut href={genrankCategoryUrl(key)} label={`${name} GenRank.com 카테고리`} />
      </h1>
      <p>
        {formatEditionKo(latest.data)} 에디션 ·{" "}
        <a href={genrankCategoryUrl(key)} {...GENRANK_LINK}>
          GenRank.com 카테고리
        </a>
      </p>
      {rankings.data.rankings.length ? null : <p>이 카테고리는 이번 주 측정 기록이 비어 있습니다. 순위뽑기에서 다른 카테고리를 골라 주세요.</p>}
      <ol>
        {rankings.data.rankings.slice(0, 16).map((row) => (
          <li key={row.id}>
            <Link href={brandPath(row.id)}>
              {row.rank}위 {row.name}
            </Link>
            <GenrankOut href={genrankBrandUrl(row.slug || row.id, row.url)} label={`${row.name} ${row.rank}위`} />
            {" · "}
            {formatEditionKo(latest.data)}
          </li>
        ))}
      </ol>
      <p>
        <Link href={machinePath(key)}>이 카테고리 순위뽑기</Link>
      </p>
      <p>출처: GenRank.com</p>
    </main>
  );
}
