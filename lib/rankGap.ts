import { closeRate, type FtcBrand } from "./ftc";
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

  const ai = [...sides].sort((a, b) => a.liveRank - b.liveRank || a.brand.genrankName.localeCompare(b.brand.genrankName, "ko"))[0];
  const paybackPool = sides.filter((item) => item.paybackMonths != null);
  const payback = paybackPool.length
    ? [...paybackPool].sort((a, b) => (a.paybackMonths || 0) - (b.paybackMonths || 0) || a.liveRank - b.liveRank)[0]
    : null;
  const closePool = sides.filter((item) => item.closeRate != null);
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
