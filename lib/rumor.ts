import { findMachineCategory, isCategoryKey } from "./categories";
import { formatEditionKo } from "./dates";
import { getCitations, latestCompletedWeekStart } from "./genrank";
import { loadCatalog, within } from "./machine";
import type { CategoryCitationsResponse, CitationDomain, LoadFail } from "./types";
import { genrankCategoryUrl } from "./urls";

const PART_LIMIT_MS = 8500;
const TOP_DOMAINS = 8;

export type SourceKind = "blog" | "community" | "social" | "media" | "other";

const KINDS: Array<{ kind: SourceKind; label: string }> = [
  { kind: "blog", label: "블로그" },
  { kind: "community", label: "커뮤니티" },
  { kind: "social", label: "SNS·영상" },
  { kind: "media", label: "언론" },
  { kind: "other", label: "기타·공식" },
];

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
  weekStart: string;
  editionLabel: string;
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

export async function loadRumor(categoryKey: string): Promise<{ ok: true; data: RumorPayload } | LoadFail> {
  const missing: LoadFail = { ok: false, status: 404, code: "NOT_FOUND", message: "소문방에 없는 업종입니다. 다른 업종을 골라 주세요." };
  if (!isCategoryKey(categoryKey)) return missing;
  const [latest, catalog] = await Promise.all([latestCompletedWeekStart(true), loadCatalog(true)]);
  const listed = catalog.find((item) => item.key === categoryKey);
  const featured = findMachineCategory(categoryKey);
  if (!listed && (catalog.length || !featured)) return missing;
  if (!latest.ok) return latest;

  const citations = await within(getCitations(categoryKey, latest.data, true), PART_LIMIT_MS);
  if (!citations?.ok) {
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
      weekStart: latest.data,
      editionLabel: `${formatEditionKo(latest.data)} 에디션`,
      sources: buildSources(citations.data),
      staleAt: latest.staleAt || citations.staleAt,
    },
  };
}
