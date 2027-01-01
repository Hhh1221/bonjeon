import ftcFile from "@/data/ftc-franchises.json";
import { MACHINE_CATEGORIES } from "./categories";
import { formatEditionKo } from "./dates";
import { getQuestionResults, getRankings, getRegions, latestCompletedWeekStart } from "./genrank";
import { safeCitationTitle } from "./copy";
import { brandKey, within } from "./machine";
import type { QuestionResultsResponse, RegionRow } from "./types";
import { genrankBrandUrl, genrankQuestionUrl } from "./urls";

export const DEFAULT_REGION = "seoul-gangnam";
export const DEFAULT_LEAF = "places-cafes";
const WAIT_MS = 8000;

interface FtcBrand {
  genrankId: string;
  genrankName: string;
  ftcBrandName: string;
  categoryKey: string;
}

const ftc = ftcFile as { brands: FtcBrand[] };

const LEAF_LABEL: Record<string, string> = Object.fromEntries(MACHINE_CATEGORIES.map((item) => [item.key, item.tab]));

export interface LocalRegionOption {
  slug: string;
  name: string;
  level: RegionRow["level"];
  parentSlug: string | null;
  leaves: Array<{ key: string; label: string; published: boolean }>;
}

export interface LocalShop {
  id: string;
  slug: string | null;
  name: string;
  mentions: number;
  answers: number;
  kind: "franchise" | "local";
  ftcId: string | null;
  genrankUrl: string;
}

export interface LocalCitation {
  url: string;
  title: string;
  domain: string;
  typeLabel: string;
  count: number;
}

export interface LocalBiasPayload {
  regionSlug: string;
  regionName: string;
  leaf: string;
  leafLabel: string;
  weekStart: string;
  editionLabel: string;
  questionSlug: string;
  questionUrl: string;
  discovery: string;
  franchiseCount: number;
  localCount: number;
  blogReviewPercent: number;
  shops: LocalShop[];
  citations: LocalCitation[];
  staleAt?: string;
}

export interface LocalBiasHome {
  regions: LocalRegionOption[];
  payload: LocalBiasPayload | null;
  note: string;
}

function leafLabel(key: string) {
  return LEAF_LABEL[key] || key;
}

function regionOptions(rows: RegionRow[]): LocalRegionOption[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return rows.map((row) => ({
    slug: row.slug,
    name: row.name_ko,
    level: row.level,
    parentSlug: row.parent_id ? byId.get(row.parent_id)?.slug || null : null,
    leaves: (row.leaves || [])
      .filter((leaf) => leaf.key)
      .map((leaf) => ({ key: leaf.key, label: leafLabel(leaf.key), published: leaf.published })),
  }));
}

function citationTitle(title: string | null | undefined, domain: string) {
  return safeCitationTitle(title, domain) || "출처 글";
}

function citationKind(domain: string, type?: string | null) {
  if (/^(m\.)?blog\.|\.tistory\.com$|\.blogspot\.com$|^brunch\.co\.kr$/.test(domain) || type === "blog") return "블로그";
  if (type === "community") return "커뮤니티";
  if (type === "social") return "SNS·영상";
  if (type === "media") return "언론";
  if (type === "directory") return "지도·목록";
  return "기타";
}

function isReviewKind(label: string) {
  return label === "블로그" || label === "커뮤니티" || label === "SNS·영상" || label === "언론";
}

function franchiseIndex(nationalNames: string[]) {
  const keys = new Map<string, { ftcId: string | null }>();
  for (const brand of ftc.brands) {
    for (const name of [brand.genrankName, brand.ftcBrandName]) {
      const key = brandKey(name);
      if (key) keys.set(key, { ftcId: brand.genrankId || null });
    }
  }
  for (const name of nationalNames) {
    const key = brandKey(name);
    if (key && !keys.has(key)) keys.set(key, { ftcId: null });
  }
  return keys;
}

function matchFranchise(name: string, keys: Map<string, { ftcId: string | null }>) {
  const key = brandKey(name);
  if (keys.has(key)) return keys.get(key) || { ftcId: null };
  for (const [franchise, value] of keys) {
    if (franchise.length >= 2 && key.startsWith(franchise)) return value;
  }
  return null;
}

function discoveryLine(payload: Omit<LocalBiasPayload, "discovery">) {
  const top = payload.shops.slice(0, 2);
  const focus =
    top.length >= 2
      ? `${payload.regionName} ${payload.leafLabel} AI 답변은 상위 2곳(${top[0].name}·${top[1].name})에 집중됐고`
      : top.length === 1
        ? `${payload.regionName} ${payload.leafLabel} AI 답변은 ${top[0].name}에 모였고`
        : `${payload.regionName} ${payload.leafLabel} AI 답변에서 가게 이름을 확인하지 못했고`;
  return `${focus}, 확인된 출처 중 블로그·외부 리뷰가 ${payload.blogReviewPercent}%입니다. 전국 프랜차이즈 ${payload.franchiseCount}곳 vs 이 지역 로컬 ${payload.localCount}곳.`;
}

function buildPayload(
  region: LocalRegionOption,
  leaf: string,
  weekStart: string,
  results: QuestionResultsResponse,
  nationalNames: string[],
  staleAt?: string,
): LocalBiasPayload | null {
  const ok = (results.responses || []).filter((item) => item.status === "ok");
  if (!ok.length) return null;

  const shops = new Map<string, { id: string; slug: string | null; name: string; mentions: number }>();
  const cites = new Map<string, LocalCitation>();
  let citeTotal = 0;
  let reviewCites = 0;

  for (const response of ok) {
    const seen = new Set<string>();
    for (const entity of response.entities || []) {
      if (!entity.name) continue;
      const key = entity.id || brandKey(entity.name);
      if (seen.has(key)) continue;
      seen.add(key);
      const current = shops.get(key) || { id: entity.id, slug: entity.slug, name: entity.name, mentions: 0 };
      current.mentions += 1;
      shops.set(key, current);
    }
    for (const citation of response.citations || []) {
      if (!citation.domain && !citation.url) continue;
      citeTotal += 1;
      const typeLabel = citationKind(citation.domain || "", citation.type);
      if (isReviewKind(typeLabel)) reviewCites += 1;
      const id = citation.url || `${citation.domain}:${citation.title || ""}`;
      const current = cites.get(id) || {
        url: citation.url || "",
        title: citationTitle(citation.title, citation.domain || ""),
        domain: citation.domain || "",
        typeLabel,
        count: 0,
      };
      current.count += 1;
      cites.set(id, current);
    }
  }

  const keys = franchiseIndex(nationalNames);
  const ranked = [...shops.values()]
    .sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name, "ko"))
    .map((shop) => {
      const hit = matchFranchise(shop.name, keys);
      return {
        ...shop,
        answers: ok.length,
        kind: hit ? ("franchise" as const) : ("local" as const),
        ftcId: hit?.ftcId || null,
        genrankUrl: genrankBrandUrl(shop.slug || shop.id),
      };
    });

  if (!ranked.length) return null;

  const franchiseCount = ranked.filter((shop) => shop.kind === "franchise").length;
  const localCount = ranked.length - franchiseCount;
  const blogReviewPercent = citeTotal ? Math.round((reviewCites * 100) / citeTotal) : 0;
  const questionSlug = results.question?.slug || `${leaf}--${region.slug}`;
  const base = {
    regionSlug: region.slug,
    regionName: region.name,
    leaf,
    leafLabel: leafLabel(leaf),
    weekStart,
    editionLabel: `${formatEditionKo(weekStart)} 에디션`,
    questionSlug,
    questionUrl: genrankQuestionUrl(questionSlug),
    franchiseCount,
    localCount,
    blogReviewPercent,
    shops: ranked,
    citations: [...cites.values()].sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain)).slice(0, 12),
    staleAt,
  };
  return { ...base, discovery: discoveryLine(base) };
}

export async function loadLocalRegions(urgent = false): Promise<{ regions: LocalRegionOption[]; note: string }> {
  const loaded = await getRegions(urgent);
  if (!loaded.ok) return { regions: [], note: loaded.message };
  return { regions: regionOptions(loaded.data.regions || []), note: "" };
}

export async function loadLocalBias(regionSlug: string, leaf: string, urgent = false): Promise<{ ok: true; data: LocalBiasPayload } | { ok: false; message: string }> {
  const [regionsLoaded, weekLoaded] = await Promise.all([getRegions(urgent), latestCompletedWeekStart(urgent)]);
  if (!regionsLoaded.ok) return { ok: false, message: regionsLoaded.message };
  const regions = regionOptions(regionsLoaded.data.regions || []);
  const region = regions.find((item) => item.slug === regionSlug);
  if (!region) return { ok: false, message: "이 지역은 목록에 없습니다. 다른 동네를 골라 주세요." };
  const leafOk = region.leaves.some((item) => item.key === leaf && item.published);
  if (!leafOk) return { ok: false, message: "이 동네에서는 그 업종 기록이 아직 없습니다. 다른 업종을 골라 주세요." };

  const weekStart = weekLoaded.ok ? weekLoaded.data : "";
  const slug = `${leaf}--${region.slug}`;
  const [results, rankings] = await Promise.all([
    getQuestionResults(slug, weekStart || undefined),
    within(getRankings(leaf, weekStart || undefined, 50, urgent), WAIT_MS),
  ]);
  if (!results.ok) return { ok: false, message: results.message || "이 동네 기록을 받지 못했습니다. 잠시 후 다시 열어 주세요." };

  const nationalNames = rankings?.ok ? rankings.data.rankings.map((row) => row.name) : [];
  const payload = buildPayload(region, leaf, results.data.week_start || weekStart, results.data, nationalNames, results.staleAt);
  if (!payload) return { ok: false, message: "이 지역·업종에서는 이번 주 AI가 부른 가게 기록이 없습니다." };
  return { ok: true, data: payload };
}

export async function loadLocalHome(): Promise<LocalBiasHome> {
  const regions = await loadLocalRegions(true);
  const loaded = await loadLocalBias(DEFAULT_REGION, DEFAULT_LEAF, true);
  return {
    regions: regions.regions,
    payload: loaded.ok ? loaded.data : null,
    note: loaded.ok ? regions.note : loaded.message,
  };
}
