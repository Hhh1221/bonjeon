import ftcFile from "@/data/ftc-franchises.json";
import type { BonjeonBrand, BonjeonCitation, BonjeonPayload, ExitLabel } from "@/lib/bonjeonCalc";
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
      title: titled?.title || domain.domain,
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
      const seen = new Set<string>();
      const brands: BonjeonBrand[] = [];
      for (const brand of ftc.brands) {
        if (brand.categoryKey !== category.key || seen.has(brand.genrankId)) continue;
        seen.add(brand.genrankId);
        const live = matchRank(brand, liveRows);
        const closed = (brand.stores.contractEnded || 0) + (brand.stores.contractCancelled || 0);
        const nameChanged = brand.stores.nameChanged || 0;
        const exitCount = closed + nameChanged;
        const franchiseCount = brand.stores.franchiseCount || 0;
        const exitRate = franchiseCount > 0 ? exitCount / franchiseCount : 0;
        const past = historyMap.get(brand.genrankId) || (live ? historyMap.get(live.id) : undefined);
        brands.push({
          id: brand.genrankId,
          name: brand.genrankName,
          categoryKey: category.key,
          rank: live?.rank ?? brand.genrankRank,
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
      brands.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ko"));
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
