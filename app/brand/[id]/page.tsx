import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { closeRate, closedCount, findBrands, FTC_DATA, thousandToWon } from "@/lib/ftc";
import { aiOftenLabel } from "@/lib/bonjeon";
import { formatEditionKo } from "@/lib/dates";
import { formatWon } from "@/lib/money";
import { getCitations } from "@/lib/genrank";
import { pageMetadata } from "@/lib/seo";
import { categoryPath, comparePath, ftcViewerUrl, GENRANK_LINK, genrankBrandUrl, genrankCategoryUrl } from "@/lib/urls";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const brand = findBrands(decodeURIComponent(id))[0];
  if (!brand) return { title: "브랜드를 찾을 수 없음" };
  return pageMetadata({
    title: `${brand.genrankName} 대조`,
    description: `${brand.genrankName} · ${aiOftenLabel(brand.genrankRank)} · 공정위 ${brand.year}년 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게. 출처: GenRank.com`,
    path: `/brand/${encodeURIComponent(brand.genrankId)}`,
    imagePath: `/brand/${encodeURIComponent(id)}/opengraph-image`,
  });
}

export default async function BrandPage({ params }: Props) {
  const { id } = await params;
  const matches = findBrands(decodeURIComponent(id));
  const brand = matches[0];
  if (!brand) notFound();
  const citations = await getCitations(brand.categoryKey, brand.weekStart);
  const rate = closeRate(brand);
  const annualSalesWon = thousandToWon(brand.stores.avgSalesThousand);
  const monthlySalesWon = annualSalesWon / 12;
  const closed = closedCount(brand);
  return (
    <main className="wrap">
      <section className="hero-block">
        <h1>{brand.genrankName}</h1>
        <p className="lead">
          {matches
            .map((item) => `${item.categoryName} ${formatEditionKo(item.weekStart)} · ${aiOftenLabel(item.genrankRank)}`)
            .join(" · ")}{" "}
          · 공정위 {brand.year}년 {brand.ftcBrandName}
        </p>
        <p className="genrank-link-row">
          <a href={genrankBrandUrl(brand.genrankSlug || brand.genrankId)} {...GENRANK_LINK}>
            GenRank.com 브랜드
          </a>
          <a href={genrankCategoryUrl(brand.categoryKey)} {...GENRANK_LINK}>
            GenRank.com 업종
          </a>
        </p>
      </section>
      <section className="quiz-card">
        <ul className="inset-list">
          <li className="cite-row">
            <p className="kicker">가게 여는 기본 돈</p>
            <p>{formatWon(thousandToWon(brand.startup.totalThousand))}</p>
            <p className="muted">가게 보증금·권리금은 별도</p>
            <p className="muted">
              가맹비 {formatWon(thousandToWon(brand.startup.franchiseFeeThousand))} · 교육비 {formatWon(thousandToWon(brand.startup.educationFeeThousand))} · 본사 보증금{" "}
              {formatWon(thousandToWon(brand.startup.depositThousand))} · 기타 {formatWon(thousandToWon(brand.startup.otherFeeThousand))}
            </p>
          </li>
          <li className="cite-row">
            <p className="kicker">한 달 평균 파는 돈</p>
            <p>{formatWon(monthlySalesWon)}</p>
            <p className="muted">재료비·월세·알바비 빼기 전</p>
            <p className="muted">1년 평균 {formatWon(annualSalesWon)} · 같은 면적 기준 {formatWon(thousandToWon(brand.stores.areaAvgSalesThousand))}</p>
          </li>
          <li className="cite-row">
            <p className="kicker">작년에 문 닫은 가게</p>
            <p>
              {closed}곳{rate != null ? ` · 100곳 중 ${rate.toFixed(1)}곳` : ""}
            </p>
            <p className="muted">
              지금 가게 {brand.stores.franchiseCount}곳 · 새로 연 가게 {brand.stores.newStores}곳 · 기간이 끝나 닫은 곳 {brand.stores.contractEnded} · 중도에 끊은 곳 {brand.stores.contractCancelled} · 주인 바뀐 곳 {brand.stores.nameChanged}
            </p>
          </li>
        </ul>
      </section>
      <section className="quiz-card discovery-card">
        <div className="quiz-head">
          <h2>인용 출처</h2>
        </div>
        {citations.ok && citations.data.domains.length ? (
          <ul className="inset-list">
            {citations.data.domains.slice(0, 6).map((item) => (
              <li key={item.domain} className="cite-row">
                <p>
                  {item.domain}
                  {item.urls[0]?.title ? ` · ${item.urls[0].title}` : ""}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted inset-pad">이번 측정 주 GenRank.com 인용 응답이 비어 있습니다. 내일 한도가 회복된 뒤 다시 열어 보세요.</p>
        )}
        <p className="source-foot muted">출처: GenRank.com · 공정위 {FTC_DATA.meta.year}년</p>
      </section>
      <div className="action-bar">
        <Link className="btn wide" href={comparePath({ categoryKey: brand.categoryKey, leftId: brand.genrankId, budgetManwon: 10000 })}>
          이 브랜드로 대조하기
        </Link>
        <a className="btn secondary wide" href={genrankBrandUrl(brand.genrankSlug || brand.genrankId)} {...GENRANK_LINK}>
          GenRank 원문 보기
        </a>
        <a className="btn secondary wide" href={ftcViewerUrl()} rel="noopener noreferrer" target="_blank">
          공정위 공개 자료 보기
        </a>
        {matches.map((item) => (
          <Link key={item.categoryKey} className="btn secondary wide" href={categoryPath(item.categoryKey)}>
            {item.categoryName} 허브
          </Link>
        ))}
      </div>
      <p className="muted">
        <a href={genrankCategoryUrl(brand.categoryKey)} {...GENRANK_LINK}>
          GenRank.com 카테고리
        </a>
      </p>
    </main>
  );
}
