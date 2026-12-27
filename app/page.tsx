import type { Metadata } from "next";
import { HomeCompare } from "@/components/HomeCompare";
import { budgetMaxManwon, clampBudgetManwon } from "@/lib/bonjeon";
import { FTC_CATEGORIES, FTC_DATA } from "@/lib/ftc";
import { formatEditionKo } from "@/lib/dates";
import { getCitations } from "@/lib/genrank";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "창업 본전 — 가게 여는 기본 돈과 본전 시간",
  description:
    "계약 전, 내 예산으로 GenRank.com이 자주 부른 브랜드와 공정거래위원회 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게를 비교합니다. 출처: GenRank.com",
};

type Props = {
  searchParams: Promise<{ budget?: string; cat?: string; a?: string; b?: string; margin?: string }>;
};

export default async function HomePage({ searchParams }: Props) {
  const query = await searchParams;
  const citationPairs = await Promise.all(
    FTC_CATEGORIES.map(async (cat) => {
      const result = await getCitations(cat.key, FTC_DATA.meta.genrankWeekStart);
      return [cat.key, result.ok ? result.data.domains.map((item) => item.domain) : []] as const;
    }),
  );
  const citations = Object.fromEntries(citationPairs);
  const budget = clampBudgetManwon(Number(query.budget || "10000") || 10000, budgetMaxManwon(FTC_DATA.brands));
  const margin = Number(query.margin || "15") || 15;

  return (
    <HomeCompare
      brands={FTC_DATA.brands}
      citations={citations}
      editionLabel={formatEditionKo(FTC_DATA.meta.genrankWeekStart)}
      year={FTC_DATA.meta.year}
      initialBudget={budget}
      initialCat={query.cat || "places-cafes"}
      initialA={query.a}
      initialB={query.b}
      initialMargin={margin}
    />
  );
}
