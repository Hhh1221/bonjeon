import { BONJEON_CATEGORIES, loadBonjeonBrands } from "./bonjeon";
import { paybackMonths, type BonjeonBrand } from "./bonjeonCalc";
import { formatEditionKo } from "./dates";
import { latestCompletedWeekStart } from "./genrank";
import type { GameBrand, GamePayload } from "./games";
import { within } from "./machine";
import type { LoadFail } from "./types";

const LOAD_LIMIT_MS = 8500;
const MARGIN = 0.15;

function toGame(brand: BonjeonBrand): GameBrand | null {
  if (!brand.rankLive || brand.startupThousand <= 0) return null;
  const months = paybackMonths(brand.startupThousand, brand.avgSalesThousand, MARGIN);
  if (months == null || !Number.isFinite(months)) return null;
  const category = BONJEON_CATEGORIES.find((item) => item.key === brand.categoryKey);
  return {
    id: brand.id,
    name: brand.name.replace(/\s*\([^)]*\)/g, "").trim() || brand.name,
    categoryKey: brand.categoryKey,
    categoryName: category?.name || brand.categoryKey,
    rank: brand.rank,
    genrankUrl: brand.genrankUrl,
    startupThousand: brand.startupThousand,
    months,
    exitRate: brand.exitRate,
    closed: brand.closed,
    nameChanged: brand.nameChanged,
    franchiseCount: brand.franchiseCount,
    year: brand.year,
  };
}

function unique(brands: GameBrand[]) {
  const seen = new Set<string>();
  return brands.filter((brand) => {
    const key = `${brand.categoryKey}:${brand.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function loadGames(): Promise<{ ok: true; data: GamePayload } | LoadFail> {
  const latest = await latestCompletedWeekStart(true);
  if (!latest.ok) return latest;
  const brands = await within(
    loadBonjeonBrands(
      BONJEON_CATEGORIES.map((item) => item.key),
      latest.data,
    ),
    LOAD_LIMIT_MS,
  );
  const ready = unique((brands || []).map(toGame).filter((brand): brand is GameBrand => Boolean(brand)));
  if (!ready.length) {
    return { ok: false, status: 503, code: "UNAVAILABLE", message: "이번 주 순위와 공정위 공시를 맞춘 브랜드가 없습니다. 잠시 뒤 다시 시도해 주세요." };
  }
  return {
    ok: true,
    data: {
      weekStart: latest.data,
      editionLabel: `${formatEditionKo(latest.data)} 에디션`,
      brands: ready.sort((a, b) => a.categoryName.localeCompare(b.categoryName, "ko") || a.rank - b.rank),
      staleAt: latest.staleAt,
    },
  };
}
