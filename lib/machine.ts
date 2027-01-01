import { categoryGroup, findMachineCategory, isCategoryKey, isRegulatedCategory, type CatalogCategory } from "./categories";
import { safeCitationTitle } from "./copy";
import { formatEditionKo, editionWeekLabel } from "./dates";
import { getCategories, getCitations, getGraph, getMatrix, getRankings, latestCompletedWeekStart } from "./genrank";
import type { CategoryGraphResponse, LoadFail } from "./types";
import { genrankBrandUrl, genrankCategoryUrl, genrankWeekCategoryUrl } from "./urls";

export type DollKind = "capsule";
export type DollStamp = "대표 인기" | "의외의 발견" | "희귀템";
export type DollRarity = "인기" | "희귀" | "초희귀";

export const DOLL_FILLS = ["#F0C93A", "#3EBEA0", "#E24B45", "#F08A62", "#2F9A78", "#F3D56A"] as const;

export interface MachineDoll {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
  score: number | null;
  kind: DollKind;
  fill: string;
  stamp: DollStamp;
  rarity: DollRarity;
  mass: number;
  size: number;
  slipChance: number;
  partners: Array<{ id: string; name: string; answers: number; genrankUrl: string }>;
  genrankUrl: string;
  aiTotal: number | null;
  aiMentioned: string[];
  blindSpot: boolean;
  sources: MachineCitation[];
  blindLine: string;
}

export interface MachineCitation {
  domain: string;
  title: string | null;
  url: string | null;
}

export interface MachinePayload {
  categoryKey: string;
  categoryTab: string;
  categoryName: string;
  weekStart: string;
  editionLabel: string;
  weekLabel: string;
  staleAt?: string;
  dolls: MachineDoll[];
  citations: MachineCitation[];
  genrankCategoryUrl: string;
  genrankWeekUrl: string;
}

export interface CapsuleDetail {
  id: string;
  partners: MachineDoll["partners"];
  sources: MachineCitation[];
  aiTotal: number | null;
  aiMentioned: string[];
  stamp: DollStamp;
  rarity: DollRarity;
  blindSpot: boolean;
  blindLine: string;
}

export interface CapsuleDetailPayload {
  citations: MachineCitation[];
  dolls: CapsuleDetail[];
  staleAt?: string;
}

const MACHINE_COUNT = 16;
/** 순위가 온 뒤 AI별 언급표를 더 기다리는 최대 시간. 넘으면 순위만으로 기계를 먼저 연다. */
const MATRIX_GRACE_MS = 1500;

/** 제한 시간 안에 못 끝내거나 실패하면 null. 부가 데이터가 화면을 붙잡지 않게 쓴다. */
export async function within<T>(work: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([work.catch(() => null), limit]);
  } finally {
    clearTimeout(timer);
  }
}

export async function loadCatalog(urgent = false): Promise<CatalogCategory[]> {
  const categories = await getCategories(urgent);
  if (!categories.ok) return [];
  return categories.data.categories
    .filter((item) => item.brands > 0 && !isRegulatedCategory(item))
    .map((item) => ({
      key: item.key,
      name: item.name_ko || item.name_en,
      group: categoryGroup(item.key, item.parent_key),
    }));
}

export function brandKey(name: string): string {
  const stripped = name
    .replace(/\([^)]*\)/g, " ")
    .replace(/[·•/]/g, " ")
    .replace(/\s+/g, "")
    .toLowerCase();
  if (
    stripped === "메가커피" ||
    stripped === "메가엠지씨커피" ||
    stripped === "메가mgc커피" ||
    stripped === "megamgccoffee" ||
    stripped === "megamgc" ||
    stripped === "megacoffee"
  ) {
    return "메가커피";
  }
  return stripped;
}

function displayName(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return cleaned || name;
}

function uniqueRankings<T extends { name: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const row of rows) {
    const key = brandKey(row.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(row);
  }
  return unique;
}

function coverageFor(
  matrix: { surfaces: Array<{ model_id: string; name: string }>; rows: Array<{ id: string; cells: Array<{ model_id: string; mentions: number }> }> },
  id: string,
): { total: number; mentioned: string[] } | null {
  const row = matrix.rows.find((item) => item.id === id);
  if (!row) return null;
  const mentioned = matrix.surfaces
    .filter((surface) => (row.cells.find((cell) => cell.model_id === surface.model_id)?.mentions || 0) > 0)
    .map((surface) => surface.name);
  return { total: matrix.surfaces.length, mentioned };
}

function citationFor(
  domain: string,
  brandName: string,
  citationByDomain: Map<string, { domain: string; urls: Array<{ url: string; title: string | null }> }>,
): MachineCitation {
  const found = citationByDomain.get(domain);
  const named = found?.urls.find((item) => item.title?.includes(brandName));
  const chosen = named || found?.urls[0];
  return {
    domain,
    title: named?.title ? safeCitationTitle(named.title, domain) : null,
    url: chosen?.url || null,
  };
}

function sourcesFor(
  id: string,
  brandName: string,
  links: Array<{ domain: string; entity_id: string; answers: number }>,
  citationByDomain: Map<string, { domain: string; urls: Array<{ url: string; title: string | null }> }>,
): MachineCitation[] {
  const linked = links
    .filter((link) => link.entity_id === id)
    .sort((a, b) => b.answers - a.answers)
    .map((link) => citationFor(link.domain, brandName, citationByDomain));
  const withUrl = linked.filter((item) => item.url);
  const picked = [...withUrl, ...linked.filter((item) => !item.url)];
  return picked.slice(0, 3);
}

function blindLine(doll: MachineDoll): string {
  const domain = doll.sources[0]?.domain;
  if (doll.aiTotal == null) {
    return domain
      ? `AI별 언급 기록은 아직 없고, 실제 ${domain} 출처만 확인됩니다.`
      : "AI별 언급 기록과 인용 출처를 아직 불러오지 못했습니다.";
  }
  const silent = doll.aiTotal - doll.aiMentioned.length;
  if (doll.aiMentioned.length === 0) {
    return domain
      ? `${doll.aiTotal}개 AI 기록에서 이 브랜드 언급이 없고, 실제 ${domain} 출처만 남아 있습니다.`
      : `${doll.aiTotal}개 AI 기록에서 이 브랜드 언급이 없습니다.`;
  }
  if (silent > 0) {
    return domain
      ? `${doll.aiTotal}개 AI 중 ${silent}곳은 이 브랜드를 부르지 않았고, 실제 ${domain} 기록으로 확인됐어요.`
      : `${doll.aiTotal}개 AI 중 ${silent}곳은 이 브랜드를 부르지 않았습니다.`;
  }
  return domain
    ? `${doll.aiTotal}개 AI가 모두 언급했고, 실제 ${domain} 기록에도 남아 있어요.`
    : `${doll.aiTotal}개 AI가 모두 이 브랜드를 언급했습니다.`;
}

export function stampForMentions(mentioned: number | null, total: number | null, rank: number): { stamp: DollStamp; rarity: DollRarity } {
  if (mentioned == null || total == null || total <= 0) {
    if (rank <= 3) return { stamp: "대표 인기", rarity: "인기" };
    return { stamp: "의외의 발견", rarity: "인기" };
  }
  if (mentioned <= 1) return { stamp: "희귀템", rarity: "초희귀" };
  if (mentioned === 2) return { stamp: "희귀템", rarity: "희귀" };
  if (mentioned <= 4) return { stamp: "의외의 발견", rarity: "인기" };
  return { stamp: "대표 인기", rarity: "인기" };
}

export function partnersFromGraph(
  graph: CategoryGraphResponse,
  dollId: string,
  limit = 2,
): MachineDoll["partners"] {
  const best = new Map<string, { id: string; name: string; answers: number; genrankUrl: string }>();
  for (const edge of graph.edges) {
    if (edge.a !== dollId && edge.b !== dollId) continue;
    const otherId = edge.a === dollId ? edge.b : edge.a;
    if (!otherId || otherId === dollId) continue;
    const node = graph.nodes.find((item) => item.id === otherId);
    if (!node) continue;
    const prev = best.get(otherId);
    if (prev && prev.answers >= edge.answers) continue;
    best.set(otherId, {
      id: node.id,
      name: displayName(node.name),
      answers: edge.answers,
      genrankUrl: genrankBrandUrl(node.slug || node.id),
    });
  }
  return [...best.values()].sort((a, b) => b.answers - a.answers || a.name.localeCompare(b.name, "ko")).slice(0, limit);
}

export async function loadMachine(categoryKey: string, week?: string): Promise<{ ok: true; data: MachinePayload } | LoadFail> {
  if (!isCategoryKey(categoryKey)) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "이 기계에 없는 카테고리입니다." };
  }
  const featured = findMachineCategory(categoryKey);
  const listedPromise = getCategories(true);
  const weekPromise = week
    ? Promise.resolve({ ok: true as const, data: week, staleAt: undefined as string | undefined })
    : latestCompletedWeekStart(true);
  const rankingsPromise = week ? getRankings(categoryKey, week, undefined, true) : null;
  const [listedResult, latestResult, earlyRankingsResult] = await Promise.allSettled([
    listedPromise,
    weekPromise,
    rankingsPromise ?? Promise.resolve(null),
  ]);
  const listed = listedResult.status === "fulfilled" ? listedResult.value : { ok: false as const };
  const latest =
    latestResult.status === "fulfilled"
      ? latestResult.value
      : { ok: false as const, status: 503, code: "UNAVAILABLE", message: "측정 주를 확인하지 못했습니다." };
  const remote = listed.ok ? listed.data.categories.find((item) => item.key === categoryKey) : null;
  if (remote && (isRegulatedCategory(remote) || remote.brands <= 0)) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "이 기계에 없는 카테고리입니다." };
  }
  if (!remote && !featured) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "이 기계에 없는 카테고리입니다." };
  }
  const category = {
    key: categoryKey,
    tab: featured?.tab || remote?.name_ko || remote?.name_en || categoryKey,
    name: featured?.name || remote?.name_ko || remote?.name_en || categoryKey,
  };

  if (!latest.ok) return latest;
  const weekStart = latest.data;

  const matrixPromise = getMatrix(category.key, true);
  matrixPromise.catch(() => undefined);
  const rankings =
    earlyRankingsResult.status === "fulfilled" && earlyRankingsResult.value
      ? earlyRankingsResult.value
      : await getRankings(category.key, weekStart, undefined, true);
  if (!rankings.ok) return rankings;
  if (!rankings.data.rankings.length) {
    return { ok: false, status: 404, code: "EMPTY_RANKINGS", message: "이 카테고리의 이번 주 언급 기록이 비어 있습니다." };
  }
  const matrix = await within(matrixPromise, MATRIX_GRACE_MS);

  const rows = uniqueRankings(rankings.data.rankings).slice(0, MACHINE_COUNT);
  const dolls: MachineDoll[] = rows.map((row, index) => {
    const coverage = matrix?.ok ? coverageFor(matrix.data, row.id) : null;
    const marks = stampForMentions(coverage ? coverage.mentioned.length : null, coverage?.total ?? null, row.rank);
    const heavy = row.rank <= 3;
    const rare = marks.rarity !== "인기";
    return {
      id: row.id,
      slug: row.slug,
      name: displayName(row.name),
      rank: row.rank,
      score: row.score,
      kind: "capsule",
      fill: DOLL_FILLS[index % DOLL_FILLS.length],
      stamp: marks.stamp,
      rarity: marks.rarity,
      mass: heavy ? 1.55 - row.rank * 0.06 : rare ? 0.52 : 0.92,
      size: Math.round((heavy ? 35 - row.rank : rare ? 31 : 33) * 0.9 * 0.78),
      slipChance: heavy ? 0.88 : rare ? 0.1 : 0.18,
      partners: [],
      genrankUrl: genrankBrandUrl(row.slug || row.id, row.url),
      aiTotal: coverage?.total ?? null,
      aiMentioned: coverage?.mentioned ?? [],
      blindSpot: Boolean(coverage && coverage.mentioned.length >= 1 && coverage.mentioned.length <= 2),
      sources: [],
      blindLine: "",
    };
  });
  for (const doll of dolls) doll.blindLine = blindLine(doll);

  const weekLabel = editionWeekLabel(rankings.data.week_start || weekStart);
  return {
    ok: true,
    data: {
      categoryKey: category.key,
      categoryTab: category.tab,
      categoryName: rankings.data.category.name_ko || category.name,
      weekStart: rankings.data.week_start || weekStart,
      editionLabel: formatEditionKo(rankings.data.week_start || weekStart),
      weekLabel,
      staleAt: rankings.staleAt || latest.staleAt,
      dolls,
      citations: [],
      genrankCategoryUrl: genrankCategoryUrl(category.key),
      genrankWeekUrl: genrankWeekCategoryUrl(weekLabel, category.key),
    },
  };
}

function settled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

export async function loadCapsuleDetails(
  categoryKey: string,
  week?: string,
  dollId?: string,
): Promise<{ ok: true; data: CapsuleDetailPayload } | LoadFail> {
  const machine = await loadMachine(categoryKey, week);
  if (!machine.ok) return machine;

  const [graphResult, citationsResult, matrixResult] = await Promise.allSettled([
    getGraph(categoryKey),
    getCitations(categoryKey, machine.data.weekStart),
    getMatrix(categoryKey),
  ]);
  const graph = settled(graphResult);
  const citations = settled(citationsResult);
  const matrix = settled(matrixResult);

  const citationRows: MachineCitation[] = citations?.ok
    ? citations.data.domains.slice(0, 4).map((domain) => ({
        domain: domain.domain,
        title: safeCitationTitle(domain.urls[0]?.title, domain.domain),
        url: domain.urls[0]?.url || null,
      }))
    : [];

  const citationByDomain = new Map<string, { domain: string; urls: Array<{ url: string; title: string | null }> }>();
  if (citations?.ok) {
    for (const domain of citations.data.domains) {
      citationByDomain.set(domain.domain, {
        domain: domain.domain,
        urls: domain.urls.map((item) => ({ url: item.url, title: item.title })),
      });
    }
  }

  const dolls = machine.data.dolls
    .filter((doll) => !dollId || doll.id === dollId)
    .map((doll) => {
      const partners = graph?.ok ? partnersFromGraph(graph.data, doll.id, 2) : [];
      const coverage = matrix?.ok ? coverageFor(matrix.data, doll.id) : null;
      const marks = stampForMentions(coverage ? coverage.mentioned.length : doll.aiMentioned.length || null, coverage?.total ?? doll.aiTotal, doll.rank);
      const next: MachineDoll = {
        ...doll,
        partners,
        stamp: coverage ? marks.stamp : doll.stamp,
        rarity: coverage ? marks.rarity : doll.rarity,
        aiTotal: coverage?.total ?? null,
        aiMentioned: coverage?.mentioned ?? [],
        blindSpot: Boolean(coverage && coverage.mentioned.length >= 1 && coverage.mentioned.length <= 2),
        sources: sourcesFor(doll.id, doll.name, graph?.ok ? graph.data.sources.links : [], citationByDomain),
        blindLine: "",
      };
      next.blindLine = blindLine(next);
      return {
        id: next.id,
        partners: next.partners,
        sources: next.sources,
        aiTotal: next.aiTotal,
        aiMentioned: next.aiMentioned,
        stamp: next.stamp,
        rarity: next.rarity,
        blindSpot: next.blindSpot,
        blindLine: next.blindLine,
      };
    });

  if (dollId && !dolls.length) {
    return { ok: false, status: 404, code: "NOT_FOUND", message: "이 기계에 없는 인형입니다." };
  }

  return {
    ok: true,
    data: {
      citations: citationRows,
      dolls,
      staleAt:
        machine.data.staleAt ||
        (graph?.ok ? graph.staleAt : undefined) ||
        (citations?.ok ? citations.staleAt : undefined) ||
        (matrix?.ok ? matrix.staleAt : undefined),
    },
  };
}
