import { isCategoryKey, isRegulatedCategory, type CatalogCategory } from "./categories";
import { formatEditionKo } from "./dates";
import { getCategories, getCitations, getGraph, getMatrix, getRankings, latestCompletedWeekStart } from "./genrank";
import { brandKey, loadCatalog, within } from "./machine";
import type { LoadFail } from "./types";
import { genrankBrandUrl, genrankCategoryUrl } from "./urls";

export type VsAsk = "mentions" | "rank" | "rise";

export interface VsBrandCard {
  id: string;
  name: string;
  rank: number;
  previousRank: number | null;
  mentionHit: number | null;
  mentionTotal: number | null;
  genrankUrl: string;
  citations: string[];
}

export interface VsRound {
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  editionLabel: string;
  ask: VsAsk;
  question: string;
  left: VsBrandCard;
  right: VsBrandCard;
  winnerId: string | null;
  categoryUrl: string;
  citations: string[];
  catalog: CatalogCategory[];
}

/** 순위가 온 뒤 언급표·인용 기록을 더 기다리는 최대 시간. 넘으면 없는 채로 문제를 연다. */
const EXTRA_GRACE_MS = 1500;

const QUESTIONS: Record<VsAsk, string> = {
  mentions: "6개 AI가 더 많이 언급한 브랜드는?",
  rank: "이번 주 순위가 더 높은 브랜드는?",
  rise: "지난주보다 순위가 더 오른 브랜드는?",
};

function hashSeed(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickIndex(seed: number, size: number) {
  return size ? seed % size : 0;
}

function mentionCount(
  matrix: { surfaces: Array<{ model_id: string }>; rows: Array<{ id: string; cells: Array<{ model_id: string; mentions: number }> }> } | null,
  id: string,
) {
  if (!matrix) return { hit: null, total: null };
  const row = matrix.rows.find((item) => item.id === id);
  if (!row) return { hit: 0, total: matrix.surfaces.length };
  const hit = matrix.surfaces.filter((surface) => (row.cells.find((cell) => cell.model_id === surface.model_id)?.mentions || 0) > 0).length;
  return { hit, total: matrix.surfaces.length };
}

function riseScore(brand: VsBrandCard) {
  if (brand.previousRank == null) return null;
  return brand.previousRank - brand.rank;
}

function winnerFor(ask: VsAsk, left: VsBrandCard, right: VsBrandCard): string | null {
  if (ask === "rank") {
    if (left.rank === right.rank) return null;
    return left.rank < right.rank ? left.id : right.id;
  }
  if (ask === "mentions") {
    if (left.mentionHit == null || right.mentionHit == null || left.mentionHit === right.mentionHit) return null;
    return left.mentionHit > right.mentionHit ? left.id : right.id;
  }
  const leftRise = riseScore(left);
  const rightRise = riseScore(right);
  if (leftRise == null || rightRise == null || leftRise === rightRise) return null;
  return leftRise > rightRise ? left.id : right.id;
}

function chooseAsk(left: VsBrandCard, right: VsBrandCard, preferred?: VsAsk | null): VsAsk | null {
  const order: VsAsk[] = preferred ? [preferred, "mentions", "rank", "rise"] : ["mentions", "rank", "rise"];
  return order.find((ask) => winnerFor(ask, left, right)) || null;
}

export async function loadVsRound(input: {
  category?: string;
  leftId?: string;
  rightId?: string;
  ask?: string;
  seed?: string;
}): Promise<{ ok: true; data: VsRound } | LoadFail> {
  const [catalog, latest] = await Promise.all([loadCatalog(true), latestCompletedWeekStart(true)]);
  if (!latest.ok) return latest;

  const requested = input.category && isCategoryKey(input.category) ? input.category : "";
  const pool = catalog.length ? catalog : [{ key: "places-cafes", name: "카페 및 베이커리", group: "먹거리·장소" as const }];
  const seedBase = input.seed || `${latest.data}:${requested || "default"}`;
  const seed = hashSeed(seedBase);
  const categoryKey =
    requested && pool.some((item) => item.key === requested)
      ? requested
      : input.seed
        ? pool[pickIndex(seed, pool.length)]?.key || "places-cafes"
        : pool.some((item) => item.key === "places-cafes")
          ? "places-cafes"
          : pool[0]?.key || "places-cafes";

  if (requested) {
    const listed = await getCategories(true);
    const remote = listed.ok ? listed.data.categories.find((item) => item.key === requested) : null;
    if (remote && (isRegulatedCategory(remote) || remote.brands <= 0)) {
      return { ok: false, status: 404, code: "NOT_FOUND", message: "이 대결에 없는 카테고리입니다." };
    }
  }

  const matrixWork = getMatrix(categoryKey, true);
  const citationsWork = getCitations(categoryKey, latest.data);
  const graphWork = getGraph(categoryKey);
  for (const work of [matrixWork, citationsWork, graphWork]) work.catch(() => undefined);
  const rankings = await getRankings(categoryKey, latest.data, 24, true);
  if (!rankings.ok) return rankings;
  if (rankings.data.rankings.length < 2) {
    return { ok: false, status: 404, code: "EMPTY_RANKINGS", message: "이 카테고리는 이번 주 측정 기록이 비어 있습니다. 다른 카테고리를 골라 주세요." };
  }

  const [matrixResult, citationsResult, graphResult] = await Promise.all([
    within(matrixWork, EXTRA_GRACE_MS),
    within(citationsWork, EXTRA_GRACE_MS),
    within(graphWork, EXTRA_GRACE_MS),
  ]);
  const matrix = matrixResult?.ok ? matrixResult.data : null;
  const citationDomains = citationsResult?.ok ? citationsResult.data.domains.map((item) => item.domain).filter(Boolean) : [];
  const seen = new Set<string>();
  const cards: VsBrandCard[] = [];
  for (const row of rankings.data.rankings) {
    const key = brandKey(row.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const mentions = mentionCount(matrix, row.id);
    const graphCitations = graphResult?.ok
      ? graphResult.data.sources.links.filter((link) => link.entity_id === row.id).map((link) => link.domain).filter(Boolean)
      : [];
    const uniqueCitations = [...new Set(graphCitations)].slice(0, 3);
    cards.push({
      id: row.id,
      name: row.name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim() || row.name,
      rank: row.rank,
      previousRank: row.previous_rank,
      mentionHit: mentions.hit,
      mentionTotal: mentions.total,
      genrankUrl: genrankBrandUrl(row.slug || row.id, row.url),
      citations: uniqueCitations,
    });
  }
  if (cards.length < 2) {
    return { ok: false, status: 404, code: "EMPTY_RANKINGS", message: "이 카테고리는 이번 주 측정 기록이 비어 있습니다. 다른 카테고리를 골라 주세요." };
  }

  const preferredAsk = input.ask === "mentions" || input.ask === "rank" || input.ask === "rise" ? input.ask : null;
  let left = cards.find((item) => item.id === input.leftId) || null;
  let right = cards.find((item) => item.id === input.rightId) || null;
  if (!left || !right || left.id === right.id) {
    left = null;
    right = null;
    for (let step = 0; step < cards.length * 2; step += 1) {
      const a = cards[pickIndex(seed + step * 17, cards.length)];
      const b = cards[pickIndex(seed + step * 31 + 5, cards.length)];
      if (!a || !b || a.id === b.id) continue;
      if (!chooseAsk(a, b, preferredAsk)) continue;
      left = a;
      right = b;
      break;
    }
  }
  if (!left || !right) {
    left = cards[0];
    right = cards[1];
  }

  const ask = chooseAsk(left, right, preferredAsk) || "rank";
  const winnerId = winnerFor(ask, left, right);
  const mentionTotal = left.mentionTotal || right.mentionTotal || 6;
  const question =
    ask === "mentions" ? `${mentionTotal}개 AI가 더 많이 언급한 브랜드는?` : QUESTIONS[ask];
  const categoryName = rankings.data.category.name_ko || pool.find((item) => item.key === categoryKey)?.name || categoryKey;

  return {
    ok: true,
    data: {
      categoryKey,
      categoryName,
      weekStart: rankings.data.week_start || latest.data,
      editionLabel: formatEditionKo(rankings.data.week_start || latest.data),
      ask,
      question,
      left,
      right,
      winnerId,
      categoryUrl: genrankCategoryUrl(categoryKey),
      citations: citationDomains.slice(0, 4),
      catalog: pool,
    },
  };
}
