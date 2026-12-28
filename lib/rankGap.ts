import { closeRate, isSmallSample, type FtcBrand } from "./ftc";
import { calcBrand, type BrandCalc, type DeliveryInput, type TradeInput } from "./bonjeon";

/** GenRank.com API v2 실시간 순위 한 줄. 정적 JSON 순위가 아니라 이번 측정 주 응답이다. */
export interface LiveRankRow {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
  score: number | null;
  url?: string | null;
}

export interface LiveCategoryRankings {
  ok: boolean;
  weekStart: string | null;
  rankings: LiveRankRow[];
  message?: string;
}

export interface RankGapSide {
  brand: FtcBrand;
  liveRank: number;
  liveScore: number | null;
  liveSlug: string | null;
  liveUrl: string | null;
  paybackMonths: number | null;
  closeRate: number | null;
  startupWon: number;
}

export type RankGapFinding =
  | { status: "missing-api"; message?: string }
  | { status: "insufficient"; weekStart: string | null }
  | {
      status: "ready";
      weekStart: string;
      reversed: boolean;
      ai: RankGapSide;
      payback: RankGapSide | null;
      close: RankGapSide | null;
      monthGap: number | null;
      closeGapPp: number | null;
      startupGapWon: number | null;
    };

function matchLive(brand: FtcBrand, rankings: LiveRankRow[]): LiveRankRow | null {
  return (
    rankings.find((row) => row.id === brand.genrankId) ||
    rankings.find((row) => row.slug && brand.genrankSlug && row.slug === brand.genrankSlug) ||
    rankings.find((row) => row.name === brand.genrankName) ||
    null
  );
}

function toSide(calc: BrandCalc, live: LiveRankRow): RankGapSide {
  return {
    brand: calc.brand,
    liveRank: live.rank,
    liveScore: live.score,
    liveSlug: live.slug,
    liveUrl: live.url ?? null,
    paybackMonths: calc.paybackMonths,
    closeRate: calc.closeRate ?? closeRate(calc.brand),
    startupWon: calc.startupWon,
  };
}

/**
 * 공정위 정적 JSON(창업비·매출·폐점)과 GenRank.com API v2 실시간 언급 순위·점수·측정 주를 결합한다.
 * API 응답이 없거나 순위 배열이 비면 계산하지 않는다.
 */
export function findRankPaybackGap(input: {
  brands: FtcBrand[];
  live: LiveCategoryRankings | null | undefined;
  budgetManwon: number;
  marginPct: number;
  trade?: TradeInput | null;
  delivery?: DeliveryInput | null;
}): RankGapFinding {
  const live = input.live;
  if (!live || !live.ok || !live.rankings.length) {
    return { status: "missing-api", message: live?.message };
  }

  const sides = input.brands
    .map((brand) => calcBrand(brand, input.budgetManwon, input.marginPct, input.trade, input.delivery))
    .filter((calc) => calc.withinBudget)
    .map((calc) => {
      const hit = matchLive(calc.brand, live.rankings);
      return hit ? toSide(calc, hit) : null;
    })
    .filter((item): item is RankGapSide => Boolean(item));

  if (sides.length < 2) {
    return { status: "insufficient", weekStart: live.weekStart };
  }

  const headlineSides = sides.filter((item) => !isSmallSample(item.brand));
  const pool = headlineSides.length >= 2 ? headlineSides : sides;
  const ai = [...pool].sort((a, b) => a.liveRank - b.liveRank || a.brand.genrankName.localeCompare(b.brand.genrankName, "ko"))[0];
  const paybackPool = pool.filter((item) => item.paybackMonths != null);
  const payback = paybackPool.length
    ? [...paybackPool].sort((a, b) => (a.paybackMonths || 0) - (b.paybackMonths || 0) || a.liveRank - b.liveRank)[0]
    : null;
  const closePool = pool.filter((item) => item.closeRate != null);
  const close = closePool.length
    ? [...closePool].sort((a, b) => (a.closeRate || 0) - (b.closeRate || 0) || a.liveRank - b.liveRank)[0]
    : null;

  const paybackReversed = Boolean(payback && payback.brand.genrankId !== ai.brand.genrankId);
  const closeReversed = Boolean(close && close.brand.genrankId !== ai.brand.genrankId);
  const monthGap =
    paybackReversed && payback?.paybackMonths != null && ai.paybackMonths != null
      ? Math.max(0, Math.round(ai.paybackMonths - payback.paybackMonths))
      : payback?.paybackMonths != null && ai.paybackMonths != null
        ? Math.abs(Math.round(ai.paybackMonths - payback.paybackMonths))
        : null;
  const closeGapPp =
    closeReversed && close?.closeRate != null && ai.closeRate != null
      ? Math.max(0, Number((ai.closeRate - close.closeRate).toFixed(1)))
      : close?.closeRate != null && ai.closeRate != null
        ? Math.abs(Number((ai.closeRate - close.closeRate).toFixed(1)))
        : null;
  const compareSide = paybackReversed ? payback : closeReversed ? close : payback || close;
  const startupGapWon = compareSide ? Math.abs(compareSide.startupWon - ai.startupWon) : null;

  return {
    status: "ready",
    weekStart: live.weekStart || ai.brand.weekStart,
    reversed: paybackReversed || closeReversed,
    ai,
    payback,
    close,
    monthGap,
    closeGapPp,
    startupGapWon,
  };
}

export interface BrandRankDiff {
  brandId: string;
  liveRank: number;
  aiRank: number;
  paybackRank: number | null;
  rankDiff: number | null;
}

export interface LargestReversal {
  categoryKey: string;
  aiName: string;
  aiRank: number;
  realName: string;
  realRank: number;
  monthGap: number;
  aiMonths: number;
  realMonths: number;
  aiCloseRate: number | null;
  realCloseRate: number | null;
  aiStores: number;
  realStores: number;
}

export type AllGapStats =
  | { status: "missing-api" }
  | { status: "insufficient"; weekStart: string | null; matched: number }
  | {
      status: "ready";
      weekStart: string;
      matched: number;
      pairCount: number;
      reversedPairs: number;
      reversedPct: number;
      paybackReversedPairs: number;
      paybackReversedPct: number;
      closeReversedPairs: number;
      closeReversedPct: number;
      topK: number;
      topCount: number;
      topAlsoPayback: number;
      avgRankGap: number;
      largest: LargestReversal | null;
      diffs: BrandRankDiff[];
    };

const DEFAULT_TOP_K = 5;
const OVERALL_MARGIN_PCT = 15;
const OVERALL_BUDGET_MANWON = 1_000_000;

function rankByPayback(sides: RankGapSide[]): Map<string, number> {
  const ranked = [...sides]
    .filter((item) => item.paybackMonths != null)
    .sort((a, b) => (a.paybackMonths || 0) - (b.paybackMonths || 0) || a.liveRank - b.liveRank);
  return new Map(ranked.map((item, index) => [item.brand.genrankId, index + 1]));
}

function rankByAi(sides: RankGapSide[]): Map<string, number> {
  const ranked = [...sides].sort((a, b) => a.liveRank - b.liveRank || a.brand.genrankName.localeCompare(b.brand.genrankName, "ko"));
  return new Map(ranked.map((item, index) => [item.brand.genrankId, index + 1]));
}

function collectSides(brands: FtcBrand[], live: LiveCategoryRankings, budgetManwon: number, marginPct: number, trade?: TradeInput | null, delivery?: DeliveryInput | null): RankGapSide[] {
  return brands
    .map((brand) => calcBrand(brand, budgetManwon, marginPct, trade, delivery))
    .map((calc) => {
      const hit = matchLive(calc.brand, live.rankings);
      return hit ? toSide(calc, hit) : null;
    })
    .filter((item): item is RankGapSide => Boolean(item));
}

/** 현재 업종 목록의 AI 언급 순위와 본전 순위를 맞춰 rankDiff를 만든다. */
export function categoryRankDiffs(input: {
  brands: FtcBrand[];
  live: LiveCategoryRankings | null | undefined;
  budgetManwon: number;
  marginPct: number;
  trade?: TradeInput | null;
  delivery?: DeliveryInput | null;
  withinBudgetOnly?: boolean;
}): BrandRankDiff[] {
  const live = input.live;
  if (!live || !live.ok || !live.rankings.length) return [];
  const sides = collectSides(input.brands, live, input.budgetManwon, input.marginPct, input.trade, input.delivery).filter((side) =>
    input.withinBudgetOnly ? calcBrand(side.brand, input.budgetManwon, input.marginPct, input.trade, input.delivery).withinBudget : true,
  );
  const aiRanks = rankByAi(sides);
  const paybackRanks = rankByPayback(sides);
  return sides.map((side) => {
    const aiRank = aiRanks.get(side.brand.genrankId) || side.liveRank;
    const paybackRank = paybackRanks.get(side.brand.genrankId) ?? null;
    return {
      brandId: side.brand.genrankId,
      liveRank: side.liveRank,
      aiRank,
      paybackRank,
      rankDiff: paybackRank == null ? null : paybackRank - aiRank,
    };
  });
}

/**
 * 모든 업종의 GenRank.com API 실시간 순위와 공정위 본전·폐점을 결합해 전체 역전 통계를 계산한다.
 * 순위는 정적 JSON이 아니라 live.rankings의 rank만 쓴다.
 */
export function analyzeAllRankGaps(input: {
  brands: FtcBrand[];
  liveByCategory: Record<string, LiveCategoryRankings>;
  topK?: number;
}): AllGapStats {
  const topK = input.topK || DEFAULT_TOP_K;
  const lives = Object.values(input.liveByCategory);
  const anyLive = lives.some((live) => live?.ok && live.rankings.length);
  if (!anyLive) return { status: "missing-api" };

  const diffs: BrandRankDiff[] = [];
  let pairCount = 0;
  let reversedPairs = 0;
  let paybackReversedPairs = 0;
  let closeReversedPairs = 0;
  let topCount = 0;
  let topAlsoPayback = 0;
  const absGaps: number[] = [];
  let largest: LargestReversal | null = null;
  let weekStart: string | null = null;
  let matched = 0;

  const categories = [...new Set(input.brands.map((brand) => brand.categoryKey))];
  for (const categoryKey of categories) {
    const live = input.liveByCategory[categoryKey];
    if (!live?.ok || !live.rankings.length) continue;
    weekStart = weekStart || live.weekStart;
    const sides = collectSides(
      input.brands.filter((brand) => brand.categoryKey === categoryKey),
      live,
      OVERALL_BUDGET_MANWON,
      OVERALL_MARGIN_PCT,
    );
    matched += sides.length;
    const aiRanks = rankByAi(sides);
    const paybackRanks = rankByPayback(sides);
    for (const side of sides) {
      const aiRank = aiRanks.get(side.brand.genrankId) || side.liveRank;
      const paybackRank = paybackRanks.get(side.brand.genrankId) ?? null;
      const rankDiff = paybackRank == null ? null : paybackRank - aiRank;
      diffs.push({ brandId: side.brand.genrankId, liveRank: side.liveRank, aiRank, paybackRank, rankDiff });
      if (rankDiff != null) absGaps.push(Math.abs(rankDiff));
      if (side.liveRank <= topK) {
        topCount += 1;
        if (paybackRank != null && paybackRank <= topK) topAlsoPayback += 1;
      }
    }

    for (let i = 0; i < sides.length; i += 1) {
      for (let j = i + 1; j < sides.length; j += 1) {
        const left = sides[i];
        const right = sides[j];
        pairCount += 1;
        const aiBetter = left.liveRank === right.liveRank ? null : left.liveRank < right.liveRank ? left : right;
        const aiWorse = aiBetter === left ? right : aiBetter === right ? left : null;
        if (!aiBetter || !aiWorse) continue;
        const paybackReversed =
          aiBetter.paybackMonths != null && aiWorse.paybackMonths != null && aiBetter.paybackMonths > aiWorse.paybackMonths;
        const closeReversed = aiBetter.closeRate != null && aiWorse.closeRate != null && aiBetter.closeRate > aiWorse.closeRate;
        if (paybackReversed) paybackReversedPairs += 1;
        if (closeReversed) closeReversedPairs += 1;
        if (!paybackReversed && !closeReversed) continue;
        reversedPairs += 1;
        if (
          paybackReversed &&
          aiBetter.paybackMonths != null &&
          aiWorse.paybackMonths != null &&
          !isSmallSample(aiBetter.brand) &&
          !isSmallSample(aiWorse.brand)
        ) {
          const monthGap = Math.round(aiBetter.paybackMonths - aiWorse.paybackMonths);
          if (!largest || monthGap > largest.monthGap) {
            largest = {
              categoryKey,
              aiName: aiBetter.brand.genrankName,
              aiRank: aiBetter.liveRank,
              realName: aiWorse.brand.genrankName,
              realRank: aiWorse.liveRank,
              monthGap,
              aiMonths: Math.round(aiBetter.paybackMonths),
              realMonths: Math.round(aiWorse.paybackMonths),
              aiCloseRate: aiBetter.closeRate,
              realCloseRate: aiWorse.closeRate,
              aiStores: aiBetter.brand.stores.franchiseCount,
              realStores: aiWorse.brand.stores.franchiseCount,
            };
          }
        }
      }
    }
  }

  if (matched < 2 || pairCount === 0) {
    return { status: "insufficient", weekStart, matched };
  }

  const reversedPct = Number(((reversedPairs / pairCount) * 100).toFixed(1));
  const paybackReversedPct = Number(((paybackReversedPairs / pairCount) * 100).toFixed(1));
  const closeReversedPct = Number(((closeReversedPairs / pairCount) * 100).toFixed(1));
  const avgRankGap = absGaps.length ? Number((absGaps.reduce((sum, item) => sum + item, 0) / absGaps.length).toFixed(1)) : 0;

  return {
    status: "ready",
    weekStart: weekStart || "",
    matched,
    pairCount,
    reversedPairs,
    reversedPct,
    paybackReversedPairs,
    paybackReversedPct,
    closeReversedPairs,
    closeReversedPct,
    topK,
    topCount,
    topAlsoPayback,
    avgRankGap,
    largest,
    diffs,
  };
}
