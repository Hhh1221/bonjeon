import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { closeRate, closedCount, FTC_CATEGORIES, FTC_DATA, brandsForCategory, thousandToWon } from "@/lib/ftc";
import { formatWon } from "@/lib/money";
import { formatEditionKo } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { brandPath, comparePath, GENRANK_LINK, genrankBrandUrl, genrankCategoryUrl } from "@/lib/urls";

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const cat = FTC_CATEGORIES.find((item) => item.key === key);
  if (!cat) return { title: "업종을 찾을 수 없음" };
  return pageMetadata({
    title: `${cat.label} 대조`,
    description: `${cat.label}에서 AI가 자주 부른 브랜드와 공정위 ${FTC_DATA.meta.year}년 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게. 출처: GenRank.com`,
    path: `/category/${encodeURIComponent(key)}`,
    imagePath: `/category/${encodeURIComponent(key)}/opengraph-image`,
  });
}

export default async function CategoryPage({ params }: Props) {
  const { key } = await params;
  const cat = FTC_CATEGORIES.find((item) => item.key === key);
  if (!cat) notFound();
  const brands = brandsForCategory(key);
  const first = brands[0];
  const second = brands[1];
  return (
    <main className="wrap">
      <section className="hero-block">
        <h1>{cat.label}</h1>
        <p className="lead">
          {formatEditionKo(FTC_DATA.meta.genrankWeekStart)}에 AI가 자주 부른 곳과 공정위 {FTC_DATA.meta.year}년 숫자를 맞춰 둔 브랜드 {brands.length}곳입니다.
        </p>
        <p className="genrank-link-row">
          <a href={genrankCategoryUrl(key)} {...GENRANK_LINK}>
            GenRank.com 업종
          </a>
        </p>
      </section>
      {first && second ? (
        <p className="start-row">
          <Link className="btn wide" href={comparePath({ categoryKey: key, leftId: first.genrankId, rightId: second.genrankId, budgetManwon: 10000, marginPct: 15 })}>
            {first.genrankName} · {second.genrankName} 대조 시작
          </Link>
        </p>
      ) : null}
      <p className="muted">브랜드를 고르면 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게를 보고, 첫 화면에서 두 곳을 바로 비교할 수 있습니다.</p>
      {brands.length ? (
        <section className="quiz-card">
          <ul className="inset-list">
            {brands.map((brand) => (
              <li key={brand.genrankId}>
                <Link className="inset-row" href={brandPath(brand.genrankId)}>
                  <span>
                    {brand.genrankName}
                    <small className="saved-meta">
                      AI가 {brand.genrankRank}번째로 자주 부른 곳 · 가게 여는 기본 돈 {formatWon(thousandToWon(brand.startup.totalThousand))} · 작년에 문 닫은 가게 {closedCount(brand)}곳
                      {closeRate(brand) != null ? ` · 100곳 중 ${closeRate(brand)!.toFixed(1)}곳` : ""}
                    </small>
                  </span>
                </Link>
                <p className="muted source-foot">
                  <a href={genrankBrandUrl(brand.genrankSlug || brand.genrankId)} {...GENRANK_LINK}>
                    GenRank.com 브랜드
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="quiz-card empty-budget">
          <p className="lead">이 업종에서 맞춰 둔 브랜드가 없습니다.</p>
          <p className="muted">첫 화면에서 다른 업종을 고르거나 예산을 다시 맞춰 보세요.</p>
          <p>
            <Link className="btn" href="/">
              첫 화면으로
            </Link>
          </p>
        </section>
      )}
      <p className="muted">
        <a href={genrankCategoryUrl(key)} {...GENRANK_LINK}>
          GenRank.com 원문
        </a>
        {" · "}
        출처: GenRank.com · 공정위 {FTC_DATA.meta.year}년
      </p>
    </main>
  );
}
