import { isCategoryKey, isRegulatedCategory, type CatalogCategory } from "./categories";
import { formatEditionKo } from "./dates";
import { getCategories, getCitations, getGraph, getMatrix, getRankings, latestCompletedWeekStart } from "./genrank";
import { brandKey, loadCatalog, within } from "./machine";
import type { CategoryGraphResponse, LoadFail } from "./types";
import { genrankBrandUrl, genrankCategoryUrl } from "./urls";

type VsDuelAsk = "mentions" | "rank" | "rise";
export type VsAsk = VsDuelAsk | "source";

/** 출처 문제. 보기와 정답 모두 GenRank 그래프 응답의 도메인과 횟수에서만 나온다. */
export interface VsSourceQuiz {
  options: string[];
  answer: string;
  answers: number;
  weeks: number;
  /** 정답 공개 때 보여 줄 한 줄 사실 */
  fact: string;
}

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
  /** 대결은 브랜드 id, 출처 문제는 정답 도메인 */
  winnerId: string | null;
  /** 출처 문제일 때만 있다. 이때 묻는 브랜드는 left다. */
  source: VsSourceQuiz | null;
  categoryUrl: string;
  citations: string[];
  catalog: CatalogCategory[];
}

/** 순위가 온 뒤 언급표·인용 기록을 더 기다리는 최대 시간. 넘으면 없는 채로 문제를 연다. */
const EXTRA_GRACE_MS = 1500;

/** 이보다 적게 인용된 도메인은 정답으로 삼기에 기록이 부족하다. */
const MIN_SOURCE_ANSWERS = 3;

const QUESTIONS: Record<VsDuelAsk, string> = {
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

function sourceFact(domain: string, type: string | null) {
  const kind =
    /^(m\.)?blog\.naver\.com$|\.tistory\.com$|\.blogspot\.com$|^brunch\.co\.kr$/.test(domain)
      ? "블로그 글이었습니다"
      : type === "community"
        ? "커뮤니티 글이었습니다"
        : /(^|\.)(youtube|instagram|tiktok)\.com$/.test(domain)
          ? "영상·SNS 게시물이었습니다"
          : type === "media"
            ? "언론 기사였습니다"
            : null;
  return kind ? `실제로 가장 많이 참고된 출처는 공식 데이터가 아니라 ${kind}.` : "보기 중 실제로 가장 많이 참고된 출처입니다.";
}

/** 이 브랜드의 1위 출처가 분명하고 비교할 도메인이 있을 때만 문제를 만든다. 아니면 null. */
function sourceQuizFor(graph: CategoryGraphResponse, brandId: string, seed: number): VsSourceQuiz | null {
  // PC·모바일 주소는 같은 곳으로 묶는다. 두 횟수는 겹칠 수 있어 최소(low)와 최대(high)를 함께 둔다.
  const sites = new Map<string, { domain: string; type: string | null; low: number; high: number }>();
  for (const { domain, type } of graph.sources.domains) {
    const site = domain?.replace(/^(www|m)\./, "");
    if (!site || site === "genrank.com") continue;
    const answers = graph.sources.links.find((link) => link.entity_id === brandId && link.domain === domain)?.answers || 0;
    const known = sites.get(site);
    if (!known) sites.set(site, { domain, type, low: answers, high: answers });
    else {
      known.high += answers;
      if (answers > known.low) Object.assign(known, { domain, type, low: answers });
    }
  }
  const [top, ...rest] = [...sites.values()].sort((a, b) => b.low - a.low || a.domain.localeCompare(b.domain));
  if (!top || top.low < MIN_SOURCE_ANSWERS || !rest.length || rest.some((item) => item.high >= top.low)) return null;

  const order = (list: typeof rest) =>
    [...list].sort((a, b) => hashSeed(`${seed}:${a.domain}`) - hashSeed(`${seed}:${b.domain}`)).map((item) => item.domain);
  const own = order(rest.filter((item) => item.high > 0));
  const others = order(rest.filter((item) => item.high === 0));
  // 이 브랜드의 다른 출처 하나, 같은 카테고리의 다른 출처 하나를 먼저 섞는다.
  const wrong = [...own.slice(0, 1), ...others.slice(0, 1), ...own.slice(1), ...others.slice(1)].slice(0, 2);
  const options = [top.domain, ...wrong].sort((a, b) => hashSeed(`${a}:${seed}`) - hashSeed(`${b}:${seed}`));
  return { options, answer: top.domain, answers: top.low, weeks: graph.window.weeks, fact: sourceFact(top.domain, top.type) };
}

function winnerFor(ask: VsDuelAsk, left: VsBrandCard, right: VsBrandCard): string | null {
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

function chooseAsk(left: VsBrandCard, right: VsBrandCard, preferred?: VsDuelAsk | null): VsDuelAsk | null {
  const order: VsDuelAsk[] = preferred ? [preferred, "mentions", "rank", "rise"] : ["mentions", "rank", "rise"];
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
  const graphWork = getGraph(categoryKey, input.ask === "source");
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

  // 출처 문제를 청했을 때만 만든다. 기록이 부족하거나 늦으면 위에서 고른 대결로 그대로 나간다.
  let source: VsSourceQuiz | null = null;
  if (input.ask === "source" && graphResult?.ok) {
    const shared = cards.find((item) => item.id === input.leftId);
    const start = pickIndex(seed, cards.length);
    for (const brand of shared ? [shared] : [...cards.slice(start), ...cards.slice(0, start)]) {
      source = sourceQuizFor(graphResult.data, brand.id, hashSeed(`${latest.data}:${brand.id}`));
      if (!source) continue;
      if (right.id === brand.id) right = left;
      left = brand;
      break;
    }
  }

  const duelAsk = chooseAsk(left, right, preferredAsk) || "rank";
  const ask: VsAsk = source ? "source" : duelAsk;
  const winnerId = source ? source.answer : winnerFor(duelAsk, left, right);
  const mentionTotal = left.mentionTotal || right.mentionTotal || 6;
  const question =
    ask === "source"
      ? `${left.name} 언급 답변에서 AI가 가장 많이 참고한 출처는?`
      : ask === "mentions"
        ? `${mentionTotal}개 AI가 더 많이 언급한 브랜드는?`
        : QUESTIONS[ask];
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
      source,
      categoryUrl: genrankCategoryUrl(categoryKey),
      citations: citationDomains.slice(0, 4),
      catalog: pool,
    },
  };
}
