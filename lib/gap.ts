import { BONJEON_CATEGORIES, loadBonjeonBrands } from "./bonjeon";
import { paybackMonths, type BonjeonBrand } from "./bonjeonCalc";
import { findMachineCategory, isCategoryKey } from "./categories";
import { formatEditionKo } from "./dates";
import { getRankings, latestCompletedWeekStart } from "./genrank";
import { loadCatalog, within } from "./machine";
import type { LoadFail } from "./types";
import { genrankCategoryUrl } from "./urls";

/** 화면의 10초 제한보다 먼저 끝낸다. */
const PART_LIMIT_MS = 8500;
export const GAP_MARGIN = 0.15;
/** 가맹점이 몇 곳뿐이면 평균 매출이 한두 매장에 휘둘려 본전 비교에서 뺀다. */
const MIN_STORES = 10;
const TOP_GAPS = 5;
/** 반올림 차이로 생기는 1개월은 본전 반전으로 보지 않는다. */
const MIN_MONTH_GAP = 2;

export interface GapBrand {
  id: string;
  name: string;
  rank: number;
  genrankUrl: string;
  franchiseCount: number;
  closed: number;
  nameChanged: number;
  exitCount: number;
  exitRate: number;
  startupThousand: number;
  months: number | null;
  year: number;
}

export interface GapTwist {
  shaky: GapBrand;
  medianExitRate: number;
  quick: GapBrand | null;
  lead: GapBrand;
}

export interface GapItem {
  kind: "exit" | "payback";
  brand: GapBrand;
  /** 표시용으로 반올림한 본전 차이. 폐점 반전이면 null */
  monthGap: number | null;
}

export interface GapPayload {
  categoryKey: string;
  categoryName: string;
  categoryUrl: string;
  weekStart: string;
  editionLabel: string;
  hasFtc: boolean;
  twist: GapTwist | null;
  gaps: GapItem[];
  staleAt?: string;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function toGapBrand(brand: BonjeonBrand): GapBrand {
  return {
    id: brand.id,
    name: brand.name.replace(/\s*\([^)]*\)/g, "").trim() || brand.name,
    rank: brand.rank,
    genrankUrl: brand.genrankUrl,
    franchiseCount: brand.franchiseCount,
    closed: brand.closed,
    nameChanged: brand.nameChanged,
    exitCount: brand.exitCount,
    exitRate: brand.exitRate,
    startupThousand: brand.startupThousand,
    months: paybackMonths(brand.startupThousand, brand.avgSalesThousand, GAP_MARGIN),
    year: brand.year,
  };
}

function eligible(source: BonjeonBrand[]): GapBrand[] {
  return source
    .filter((brand) => brand.rankLive && brand.franchiseCount >= MIN_STORES)
    .map(toGapBrand)
    .sort((a, b) => a.rank - b.rank);
}

/** 이번 주 순위에 있고 공정위 공시와 맞는 브랜드를 AI 순위 앞뒤 절반으로 나눠 한 곳씩 고른다. */
function buildTwist(brands: GapBrand[]): GapTwist | null {
  if (!brands.length) return null;
  const half = Math.ceil(brands.length / 2);
  const front = brands.slice(0, half);
  const medianExitRate = median(brands.map((brand) => brand.exitRate));
  const above = front.filter((brand) => brand.exitRate > medianExitRate);
  const shaky = [...(above.length ? above : front)].sort((a, b) => b.exitCount - a.exitCount || a.rank - b.rank)[0];
  const quick = brands
    .slice(half)
    .filter((brand) => brand.months != null)
    .sort((a, b) => (a.months || 0) - (b.months || 0))[0];
  return { shaky, medianExitRate, quick: quick || null, lead: brands[0] };
}

/**
 * 업종 안의 반전을 실제 계산값만으로 고른다.
 * 폐점 쪽은 순위 앞쪽이고 비율이 중간값을 넘는 곳, 본전 쪽은 순위 뒤쪽이고 AI 1위보다 본전이 2개월 이상 빠른 곳.
 */
function buildGaps(brands: GapBrand[], twist: GapTwist): GapItem[] {
  const half = Math.ceil(brands.length / 2);
  const exits = brands
    .slice(0, half)
    .filter((brand) => brand.exitRate > twist.medianExitRate)
    .sort((a, b) => b.exitRate - a.exitRate || b.exitCount - a.exitCount || a.rank - b.rank)
    .map((brand): GapItem => ({ kind: "exit", brand, monthGap: null }));
  const leadMonths = twist.lead.months;
  const pays =
    leadMonths == null
      ? []
      : brands
          .slice(half)
          .filter((brand) => brand.months != null && Math.round(leadMonths) - Math.round(brand.months || 0) >= MIN_MONTH_GAP)
          .sort((a, b) => (a.months || 0) - (b.months || 0) || a.rank - b.rank)
          .map((brand): GapItem => ({ kind: "payback", brand, monthGap: Math.round(leadMonths) - Math.round(brand.months || 0) }));

  const picked: GapItem[] = [];
  const seen = new Set<string>();
  for (let i = 0; picked.length < TOP_GAPS && (i < exits.length || i < pays.length); i += 1) {
    for (const item of [exits[i], pays[i]]) {
      if (!item || seen.has(item.brand.id) || picked.length >= TOP_GAPS) continue;
      seen.add(item.brand.id);
      picked.push(item);
    }
  }
  return picked;
}

async function loadTwist(categoryKey: string, weekStart: string) {
  const rankings = await getRankings(categoryKey, weekStart, undefined, true);
  if (!rankings.ok) return null;
  const brands = eligible(await loadBonjeonBrands([categoryKey], weekStart));
  const twist = buildTwist(brands);
  return { twist, gaps: twist ? buildGaps(brands, twist) : [], staleAt: rankings.staleAt };
}

export async function loadGap(categoryKey: string): Promise<{ ok: true; data: GapPayload } | LoadFail> {
  const missing: LoadFail = { ok: false, status: 404, code: "NOT_FOUND", message: "이 부스에 없는 업종입니다. 다른 업종을 골라 주세요." };
  if (!isCategoryKey(categoryKey)) return missing;
  const [latest, catalog] = await Promise.all([latestCompletedWeekStart(true), loadCatalog(true)]);
  const listed = catalog.find((item) => item.key === categoryKey);
  const featured = findMachineCategory(categoryKey);
  if (!listed && (catalog.length || !featured)) return missing;
  if (!latest.ok) return latest;

  const hasFtc = BONJEON_CATEGORIES.some((item) => item.key === categoryKey);
  const ranked = hasFtc ? await within(loadTwist(categoryKey, latest.data), PART_LIMIT_MS) : null;
  if (hasFtc && !ranked) {
    return { ok: false, status: 503, code: "UNAVAILABLE", message: "이번 주 기록을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요." };
  }
  return {
    ok: true,
    data: {
      categoryKey,
      categoryName: listed?.name || featured?.name || categoryKey,
      categoryUrl: genrankCategoryUrl(categoryKey),
      weekStart: latest.data,
      editionLabel: `${formatEditionKo(latest.data)} 에디션`,
      hasFtc,
      twist: ranked?.twist || null,
      gaps: ranked?.gaps || [],
      staleAt: latest.staleAt || ranked?.staleAt,
    },
  };
}
