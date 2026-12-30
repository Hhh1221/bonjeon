import { BONJEON_CATEGORIES, loadBonjeonBrands } from "./bonjeon";
import { paybackMonths, type BonjeonBrand } from "./bonjeonCalc";
import { findMachineCategory, isCategoryKey } from "./categories";
import { formatEditionKo } from "./dates";
import { getCitations, getRankings, latestCompletedWeekStart } from "./genrank";
import { loadCatalog, within } from "./machine";
import type { CategoryCitationsResponse, CitationDomain, LoadFail } from "./types";
import { genrankCategoryUrl } from "./urls";

/** 화면의 10초 제한보다 먼저 끝낸다. 한쪽이 늦으면 받은 쪽만 보여 준다. */
const PART_LIMIT_MS = 8500;
export const RUMOR_MARGIN = 0.15;
/** 가맹점이 몇 곳뿐이면 평균 매출이 한두 매장에 휘둘려 본전 비교에서 뺀다. */
const MIN_STORES = 10;
const TOP_DOMAINS = 8;

export type SourceKind = "blog" | "community" | "social" | "media" | "other";

const KINDS: Array<{ kind: SourceKind; label: string }> = [
  { kind: "blog", label: "블로그" },
  { kind: "community", label: "커뮤니티" },
  { kind: "social", label: "SNS·영상" },
  { kind: "media", label: "언론" },
  { kind: "other", label: "기타·공식" },
];

export interface RumorBrand {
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

export interface RumorTwist {
  /** AI 순위 앞쪽 절반에서 폐점·명의변경이 많은 곳 */
  shaky: RumorBrand;
  /** 폐점·명의변경 비율의 업종 중간값 */
  medianExitRate: number;
  /** AI 순위 뒤쪽 절반에서 본전이 가장 빠른 곳 */
  quick: RumorBrand | null;
  /** 맞춰 본 브랜드 중 AI 순위가 가장 앞선 곳 */
  lead: RumorBrand;
}

export interface RumorSources {
  kinds: Array<{ kind: SourceKind; label: string; count: number; percent: number }>;
  blogCommunityPercent: number;
  /** GenRank가 directory(지도·목록형)로 분류한 도메인의 인용 건수 */
  directoryCount: number;
  total: number;
  domainCount: number;
  aiCount: number;
  answerCount: number;
  domains: Array<{ domain: string; label: string; count: number; url: string | null }>;
}

export interface RumorPayload {
  categoryKey: string;
  categoryName: string;
  categoryUrl: string;
  editionLabel: string;
  hasFtc: boolean;
  twist: RumorTwist | null;
  sources: RumorSources | null;
  staleAt?: string;
}

/** 유형은 GenRank 분류를 따른다. 블로그만 따로 없어 주소로 가린다. */
function kindOf({ domain, type }: CitationDomain): SourceKind {
  if (/^(m\.)?blog\.|\.tistory\.com$|\.blogspot\.com$|^brunch\.co\.kr$/.test(domain)) return "blog";
  if (type === "community" || type === "social" || type === "media") return type;
  return "other";
}

/** 반올림한 비율의 합이 100이 되게 나머지가 큰 순서로 1씩 더한다. */
function percents(counts: number[], total: number): number[] {
  const exact = counts.map((count) => (count * 100) / total);
  const result = exact.map(Math.floor);
  const order = exact.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest);
  const left = 100 - result.reduce((sum, value) => sum + value, 0);
  for (const { index } of order.slice(0, left)) result[index] += 1;
  return result;
}

function buildSources(data: CategoryCitationsResponse): RumorSources | null {
  const rows = data.domains.filter((item) => item.domain && item.responses > 0);
  const total = rows.reduce((sum, item) => sum + item.responses, 0);
  if (!total) return null;
  const counts = KINDS.map(({ kind }) => rows.filter((item) => kindOf(item) === kind).reduce((sum, item) => sum + item.responses, 0));
  const shares = percents(counts, total);
  const kinds = KINDS.map((item, index) => ({ ...item, count: counts[index], percent: shares[index] }));
  return {
    kinds,
    blogCommunityPercent: shares[0] + shares[1],
    directoryCount: rows.filter((item) => item.type === "directory").reduce((sum, item) => sum + item.responses, 0),
    total,
    domainCount: rows.length,
    aiCount: data.answers.length,
    answerCount: data.answers.reduce((sum, item) => sum + item.answers, 0),
    domains: [...rows]
      .sort((a, b) => b.responses - a.responses || a.domain.localeCompare(b.domain))
      .slice(0, TOP_DOMAINS)
      .map((item) => ({
        domain: item.domain,
        label: KINDS.find(({ kind }) => kind === kindOf(item))?.label || "",
        count: item.responses,
        url: item.urls.find(({ url }) => /^https?:\/\//.test(url))?.url || null,
      })),
  };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function toRumorBrand(brand: BonjeonBrand): RumorBrand {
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
    months: paybackMonths(brand.startupThousand, brand.avgSalesThousand, RUMOR_MARGIN),
    year: brand.year,
  };
}

/** 이번 주 순위에 있고 공정위 공시와 맞는 브랜드를 AI 순위 앞뒤 절반으로 나눠 한 곳씩 고른다. */
function buildTwist(source: BonjeonBrand[]): RumorTwist | null {
  const brands = source
    .filter((brand) => brand.rankLive && brand.franchiseCount >= MIN_STORES)
    .map(toRumorBrand)
    .sort((a, b) => a.rank - b.rank);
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

async function loadTwist(categoryKey: string, weekStart: string) {
  // 기계 화면과 같은 순위 응답이라 보통 저장된 기록을 쓴다. 먼저 받아 두면 아래 계산은 줄을 서지 않는다.
  const rankings = await getRankings(categoryKey, weekStart, undefined, true);
  if (!rankings.ok) return null;
  return { twist: buildTwist(await loadBonjeonBrands([categoryKey], weekStart)), staleAt: rankings.staleAt };
}

export async function loadRumor(categoryKey: string): Promise<{ ok: true; data: RumorPayload } | LoadFail> {
  const missing: LoadFail = { ok: false, status: 404, code: "NOT_FOUND", message: "소문방에 없는 업종입니다. 다른 업종을 골라 주세요." };
  if (!isCategoryKey(categoryKey)) return missing;
  const [latest, catalog] = await Promise.all([latestCompletedWeekStart(true), loadCatalog(true)]);
  const listed = catalog.find((item) => item.key === categoryKey);
  const featured = findMachineCategory(categoryKey);
  if (!listed && (catalog.length || !featured)) return missing;
  if (!latest.ok) return latest;

  const hasFtc = BONJEON_CATEGORIES.some((item) => item.key === categoryKey);
  const [citations, ranked] = await Promise.all([
    within(getCitations(categoryKey, latest.data, true), PART_LIMIT_MS),
    hasFtc ? within(loadTwist(categoryKey, latest.data), PART_LIMIT_MS) : null,
  ]);
  if (!citations?.ok && !ranked) {
    return citations && !citations.ok
      ? citations
      : { ok: false, status: 503, code: "UNAVAILABLE", message: "이번 주 기록을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요." };
  }
  return {
    ok: true,
    data: {
      categoryKey,
      categoryName: listed?.name || featured?.name || categoryKey,
      categoryUrl: genrankCategoryUrl(categoryKey),
      editionLabel: `${formatEditionKo(latest.data)} 에디션`,
      hasFtc,
      twist: ranked?.twist || null,
      sources: citations?.ok ? buildSources(citations.data) : null,
      staleAt: latest.staleAt || ranked?.staleAt || (citations?.ok ? citations.staleAt : undefined),
    },
  };
}
