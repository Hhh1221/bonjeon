import type { Metadata } from "next";
import { HomeCompare } from "@/components/HomeCompare";
import { budgetMaxManwon, clampBudgetManwon } from "@/lib/bonjeon";
import { FTC_CATEGORIES, FTC_DATA } from "@/lib/ftc";
import { formatEditionKo } from "@/lib/dates";
import { getCitations, getRankings, latestCompletedWeekStart } from "@/lib/genrank";
import { analyzeAllRankGaps, type LiveCategoryRankings } from "@/lib/rankGap";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Props = {
  searchParams: Promise<{ budget?: string; cat?: string; a?: string; b?: string; margin?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const cat = FTC_CATEGORIES.find((item) => item.key === query.cat);
  const left = FTC_DATA.brands.find((brand) => brand.genrankId === query.a || brand.genrankSlug === query.a);
  const right = FTC_DATA.brands.find((brand) => brand.genrankId === query.b || brand.genrankSlug === query.b);
  const title =
    left && right
      ? `${left.genrankName} vs ${right.genrankName} 본전 대조`
      : cat
        ? `${cat.label} 창업 본전`
        : "창업 본전 — 가게 여는 기본 돈과 본전 시간";
  const description =
    left && right
      ? `${left.genrankName}와 ${right.genrankName}의 GenRank.com 언급 순위와 공정위 본전·폐점률을 예산 기준으로 대조합니다. 출처: GenRank.com`
      : "계약 전, 내 예산으로 GenRank.com이 자주 부른 브랜드와 공정거래위원회 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게를 비교합니다. 출처: GenRank.com";
  return pageMetadata({
    title,
    description,
    path: "/",
    imagePath: "/opengraph-image",
  });
}

export default async function HomePage({ searchParams }: Props) {
  const query = await searchParams;
  const latestWeek = await latestCompletedWeekStart();
  const week = latestWeek.ok ? latestWeek.data : FTC_DATA.meta.genrankWeekStart;
  const citationPairs = await Promise.all(
    FTC_CATEGORIES.map(async (cat) => {
      const result = await getCitations(cat.key, week);
      return [cat.key, result.ok ? result.data.domains.map((item) => item.domain) : []] as const;
    }),
  );
  const rankingPairs = await Promise.all(
    FTC_CATEGORIES.map(async (cat) => {
      const result = await getRankings(cat.key, week);
      const live: LiveCategoryRankings = result.ok
        ? {
            ok: result.data.rankings.length > 0,
            weekStart: result.data.week_start || result.data.meta.week_start || week,
            rankings: result.data.rankings.map((row) => ({
              id: row.id,
              slug: row.slug,
              name: row.name,
              rank: row.rank,
              score: row.score,
              url: row.url ?? null,
            })),
            message: result.data.rankings.length ? undefined : "empty",
          }
        : { ok: false, weekStart: week, rankings: [], message: result.message };
      return [cat.key, live] as const;
    }),
  );
  const citations = Object.fromEntries(citationPairs);
  const liveRankings = Object.fromEntries(rankingPairs);
  const allGapStats = analyzeAllRankGaps({ brands: FTC_DATA.brands, liveByCategory: liveRankings });
  const budget = clampBudgetManwon(Number(query.budget || "10000") || 10000, budgetMaxManwon(FTC_DATA.brands));
  const margin = Number(query.margin || "15") || 15;

  return (
    <HomeCompare
      brands={FTC_DATA.brands}
      citations={citations}
      liveRankings={liveRankings}
      allGapStats={allGapStats}
      currentWeekStart={week}
      editionLabel={formatEditionKo(week)}
      year={FTC_DATA.meta.year}
      initialBudget={budget}
      initialCat={query.cat || "places-cafes"}
      initialA={query.a}
      initialB={query.b}
      initialMargin={margin}
    />
  );
}
