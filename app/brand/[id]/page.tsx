import type { Metadata } from "next";
import Link from "next/link";
import { RetryButton } from "@/components/RetryButton";
import { formatEditionKo } from "@/lib/dates";
import { isCategoryKey } from "@/lib/categories";
import { getEntityOverview, getGraph } from "@/lib/genrank";
import { partnersFromGraph } from "@/lib/machine";
import { pageMetadata } from "@/lib/seo";
import { GenrankOut } from "@/components/GenrankOut";
import { brandPath, GENRANK_LINK, genrankBrandUrl, genrankCategoryUrl, genrankQuestionUrl, naverSearchUrl } from "@/lib/urls";

export const revalidate = 3600;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ category?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const overview = await getEntityOverview(id);
  const name = overview.ok ? overview.data.entity.name : "브랜드";
  return pageMetadata({
    title: `${name} 기록`,
    description: `${name}의 GenRank.com 언급 순위와 동시 언급, 인용 출처입니다. 출처: GenRank.com`,
    path: brandPath(id),
    imagePath: `${brandPath(id)}/opengraph-image`,
  });
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const overview = await getEntityOverview(id);
  if (!overview.ok) {
    return (
      <main className="plain-page">
        <h1>브랜드 기록</h1>
        <p>{overview.message}</p>
        <div className="next-actions">
          <Link className="primary-btn" href="/claw">
            순위뽑기로 돌아가기
          </Link>
          <RetryButton />
        </div>
      </main>
    );
  }
  const entity = overview.data.entity;
  const week = overview.data.meta.week_start;
  const requested = Array.isArray(query.category) ? query.category[0] : query.category;
  const categoryKey =
    requested && isCategoryKey(requested)
      ? requested
      : overview.data.categories.find((item) => isCategoryKey(item.key))?.key || "";
  const graph = categoryKey ? await getGraph(categoryKey) : null;
  const partners = graph?.ok ? partnersFromGraph(graph.data, entity.id, 4) : [];
  return (
    <main className="plain-page">
      <p>순위뽑기</p>
      <h1>
        {entity.name}
        <GenrankOut href={genrankBrandUrl(entity.slug || entity.id)} label={`${entity.name} GenRank.com 페이지`} />
      </h1>
      <p>{week ? `${formatEditionKo(week)} 에디션` : "에디션 기록"} · 출처: GenRank.com</p>
      {overview.staleAt ? <p>이전 측정 기록을 보여 줍니다.</p> : null}
      <ul>
        {overview.data.categories.map((item) => (
          <li key={item.key}>
            {item.name_ko || item.name_en}
            <GenrankOut href={genrankCategoryUrl(item.key)} label={`${item.name_ko || item.name_en} GenRank.com 카테고리`} /> · {item.rank}위
            <GenrankOut short href={genrankBrandUrl(entity.slug || entity.id)} label={`${entity.name} ${item.rank}위`} />
            {week ? ` · ${formatEditionKo(week)}` : ""}
          </li>
        ))}
      </ul>
      <p>
        함께 언급된 곳:{" "}
        {partners.length
          ? partners.map((item, index) => (
              <span key={item.id}>
                {index ? ", " : ""}
                {item.name} {item.answers}
                <GenrankOut short href={item.genrankUrl} label={`${item.name} GenRank.com 페이지`} />
              </span>
            ))
          : "기록 없음"}
      </p>
      <ul>
        {overview.data.questions.slice(0, 4).map((item) => (
          <li key={item.slug}>
            {item.text}
            <GenrankOut href={genrankQuestionUrl(item.slug)} label={`${item.text} GenRank.com 질문`} />
            {item.mean_rank != null ? (
              <>
                {" · "}
                {item.mean_rank}위
                <GenrankOut short href={genrankQuestionUrl(item.slug)} label={`${item.text} 순위`} />
              </>
            ) : null}
          </li>
        ))}
      </ul>
      <p>인용 출처: {overview.data.sources.slice(0, 4).map((item) => item.domain).join(", ") || "기록 없음"}</p>
      <p>
        <a href={genrankBrandUrl(entity.slug || entity.id)} {...GENRANK_LINK}>
          GenRank.com 원문
        </a>
        {" · "}
        <a href={naverSearchUrl(entity.name)} target="_blank" rel="noopener noreferrer">
          네이버에서 보기
        </a>
      </p>
      <p>
        <Link href="/claw">기계로 돌아가기</Link>
      </p>
      <p>GenRank.com 해당 에디션 측정 기록 기준이며 실제 품질·판매 순위가 아닙니다.</p>
    </main>
  );
}
