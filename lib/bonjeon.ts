import ftcFile from "@/data/ftc-franchises.json";
import type { BonjeonBrand, BonjeonCitation, BonjeonPayload, ExitLabel } from "@/lib/bonjeonCalc";
import { safeCitationTitle } from "@/lib/copy";
import { getCategoryHistory, getCitations, getRankings, latestCompletedWeekStart } from "@/lib/genrank";
import { brandKey } from "@/lib/machine";
import type { CitationDomain, RankingRow } from "@/lib/types";
import { genrankBrandUrl } from "@/lib/urls";

export type { BonjeonBrand, BonjeonPayload };

export const BONJEON_CATEGORIES = [
  { key: "places-cafes", tab: "카페", name: "카페 및 베이커리" },
  { key: "services-restaurant-brands", tab: "외식", name: "외식 프랜차이즈" },
  { key: "places-dining", tab: "식당", name: "식당" },
] as const;

interface FtcBrand {
  genrankId: string;
  genrankSlug: string | null;
  genrankName: string;
  genrankRank: number;
  categoryKey: string;
  ftcBrandName: string;
  year: number;
  stores: {
    franchiseCount: number;
    contractEnded: number;
    contractCancelled: number;
    nameChanged: number;
    avgSalesThousand: number;
  };
  startup: { totalThousand: number };
}

const ftc = ftcFile as { meta: { year: number }; brands: FtcBrand[] };

function exitLabel(rate: number): ExitLabel {
  if (rate >= 0.173) return "주의: 폐점·명의변경 많음";
  if (rate >= 0.12) return "보통";
  return "안정";
}

function citationPair(domains: CitationDomain[]): BonjeonCitation[] {
  const picked: BonjeonCitation[] = [];
  for (const domain of domains) {
    const titled = domain.urls.find((item) => item.title) || domain.urls[0];
    picked.push({
      domain: domain.domain,
      title: safeCitationTitle(titled?.title, domain.domain) || domain.domain,
      url: titled?.url || null,
    });
    if (picked.length === 2) break;
  }
  return picked;
}

function historyLookup(points: Array<{ week_start: string; entity_id: string; rank: number }>, weekStart: string) {
  const byId = new Map<string, { rank: number; week: string }>();
  for (const point of points) {
    if (point.week_start === weekStart) continue;
    const current = byId.get(point.entity_id);
    if (!current || point.week_start > current.week) byId.set(point.entity_id, { rank: point.rank, week: point.week_start });
  }
  return byId;
}

function matchRank(brand: FtcBrand, rankings: RankingRow[]): RankingRow | null {
  return (
    rankings.find((row) => row.id === brand.genrankId) ||
    rankings.find((row) => brandKey(row.name) === brandKey(brand.genrankName)) ||
    null
  );
}

export function ftcGenrankIds(): string[] {
  return [...new Set(ftc.brands.map((brand) => brand.genrankId).filter(Boolean))];
}

type HistoryMap = Map<string, { rank: number; week: string }>;

function buildBrands(categoryKey: string, liveRows: RankingRow[], historyMap: HistoryMap = new Map(), liveOnly = false): BonjeonBrand[] {
  const seen = new Set<string>();
  const brands: BonjeonBrand[] = [];
  for (const brand of ftc.brands) {
    if (brand.categoryKey !== categoryKey || seen.has(brand.genrankId)) continue;
    seen.add(brand.genrankId);
    const live = matchRank(brand, liveRows);
    if (liveOnly && !live) continue;
    const closed = (brand.stores.contractEnded || 0) + (brand.stores.contractCancelled || 0);
    const nameChanged = brand.stores.nameChanged || 0;
    const exitCount = closed + nameChanged;
    const franchiseCount = brand.stores.franchiseCount || 0;
    const exitRate = franchiseCount > 0 ? exitCount / franchiseCount : 0;
    const past = historyMap.get(brand.genrankId) || (live ? historyMap.get(live.id) : undefined);
    brands.push({
      id: brand.genrankId,
      name: brand.genrankName,
      categoryKey,
      rank: live?.rank ?? brand.genrankRank,
      rankLive: Boolean(live),
      genrankUrl: genrankBrandUrl(live?.slug || brand.genrankSlug || live?.id || brand.genrankId, live?.url),
      previousRank: live?.previous_rank ?? null,
      historyRank: past?.rank ?? null,
      historyWeek: past?.week ?? null,
      ftcBrandName: brand.ftcBrandName,
      franchiseCount,
      closed,
      nameChanged,
      exitCount,
      exitRate,
      exitLabel: exitLabel(exitRate),
      avgSalesThousand: brand.stores.avgSalesThousand,
      startupThousand: brand.startup.totalThousand,
      year: brand.year,
    });
  }
  return brands.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ko"));
}

/**
 * 순위와 공정위 파일만으로 만드는 가벼운 본전 목록. 인용·과거 순위는 부르지 않는다.
 * 기계 화면과 같은 순위 응답을 쓰므로 기계에서는 추가 호출이 없다.
 */
export async function loadBonjeonBrands(categoryKeys: readonly string[], weekStart: string): Promise<BonjeonBrand[]> {
  const keys = categoryKeys.filter((key) => BONJEON_CATEGORIES.some((item) => item.key === key));
  const groups = await Promise.all(
    keys.map(async (key) => {
      const rankings = await getRankings(key, weekStart, 50, true).catch(() => null);
      return rankings?.ok ? buildBrands(key, rankings.data.rankings, undefined, true) : [];
    }),
  );
  return groups.flat();
}

export async function loadBonjeon(): Promise<BonjeonPayload | { ok: false; message: string }> {
  const latest = await latestCompletedWeekStart();
  if (!latest.ok) return { ok: false, message: latest.message };
  const weekStart = latest.data;

  const categories = await Promise.all(
    BONJEON_CATEGORIES.map(async (category) => {
      const [rankingsResult, citationsResult, historyResult] = await Promise.allSettled([
        getRankings(category.key, weekStart, 50),
        getCitations(category.key, weekStart),
        getCategoryHistory(category.key, 8, 30),
      ]);
      const rankings = rankingsResult.status === "fulfilled" ? rankingsResult.value : { ok: false as const };
      const citations = citationsResult.status === "fulfilled" ? citationsResult.value : { ok: false as const };
      const history = historyResult.status === "fulfilled" ? historyResult.value : { ok: false as const };
      const liveRows = rankings.ok ? rankings.data.rankings : [];
      const historyMap = history.ok ? historyLookup(history.data.points || [], weekStart) : new Map<string, { rank: number; week: string }>();
      const brands = buildBrands(category.key, liveRows, historyMap);
      return {
        key: category.key,
        tab: category.tab,
        name: category.name,
        brands,
        citations: citations.ok ? citationPair(citations.data.domains) : [],
        live: rankings.ok,
        staleAt: rankings.ok ? rankings.staleAt : latest.staleAt,
      };
    }),
  );

  return {
    weekStart,
    year: ftc.meta.year,
    categories,
    staleAt: latest.staleAt || categories.find((item) => item.staleAt)?.staleAt,
  };
}
