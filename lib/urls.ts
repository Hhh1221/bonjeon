const EDITION = "ko-kr";

export const SITE_URL = "https://rank-village.vercel.app";

export function siteUrl(): string {
  return SITE_URL;
}

export const GENRANK_LINK = { target: "_blank", rel: "noopener noreferrer" } as const;

function isGenrankHttpUrl(value: string): boolean {
  return /^https:\/\/(www\.)?genrank\.com\//i.test(value);
}

export function genrankHomeUrl(): string {
  return "https://www.genrank.com/ko-kr";
}

export function genrankCategoryUrl(categoryKey: string, apiUrl?: string | null): string {
  if (apiUrl && isGenrankHttpUrl(apiUrl)) return apiUrl;
  return `https://www.genrank.com/${EDITION}/c/${encodeURIComponent(categoryKey)}`;
}

export function genrankWeekCategoryUrl(weekLabel: string, categoryKey: string): string {
  return `https://www.genrank.com/${EDITION}/w/${encodeURIComponent(weekLabel)}/c/${encodeURIComponent(categoryKey)}`;
}

export function genrankBrandUrl(slugOrId: string, apiUrl?: string | null): string {
  if (apiUrl && isGenrankHttpUrl(apiUrl)) return apiUrl;
  return `https://www.genrank.com/${EDITION}/e/${encodeURIComponent(slugOrId)}`;
}

export function genrankQuestionUrl(slug: string, apiUrl?: string | null): string {
  if (apiUrl && isGenrankHttpUrl(apiUrl)) return apiUrl;
  return `https://www.genrank.com/${EDITION}/q/${encodeURIComponent(slug)}`;
}

export function genrankApiDocsUrl(): string {
  return "https://www.genrank.com/api/v2/docs.md";
}

export function brandPath(id: string): string {
  return `/brand/${encodeURIComponent(id)}`;
}

export function categoryPath(key: string): string {
  return `/category/${encodeURIComponent(key)}`;
}

/** 창업 본전 부스. 브랜드를 넘기면 그 브랜드를 왼쪽에 놓고 연다. */
export function bonjeonPath(brandId?: string): string {
  return brandId ? `/bonjeon?brand=${encodeURIComponent(brandId)}` : "/bonjeon";
}

/** 뽑은 두 브랜드를 왼쪽·오른쪽 비교로 연다. */
export function bonjeonPairPath(leftId: string, rightId: string): string {
  return `/bonjeon?left=${encodeURIComponent(leftId)}&right=${encodeURIComponent(rightId)}`;
}

export function vsPairPath(categoryKey: string, leftId: string, rightId: string): string {
  const params = new URLSearchParams({ category: categoryKey, left: leftId, right: rightId });
  return `/vs?${params.toString()}`;
}

export const BONJEON_BUDGET_PATH = "/bonjeon#bonjeon-budget";
export const BONJEON_QUESTIONS_PATH = "/bonjeon#bonjeon-questions";

export function questionPath(slug: string): string {
  return `/q/${encodeURIComponent(slug)}`;
}

export function machinePath(categoryKey: string, week?: string): string {
  if (week) return `/machine/${encodeURIComponent(categoryKey)}/${encodeURIComponent(week)}`;
  return `/machine/${encodeURIComponent(categoryKey)}`;
}

export function naverSearchUrl(name: string): string {
  return `https://search.naver.com/search.naver?query=${encodeURIComponent(name)}`;
}

export function naverMapUrl(query: string): string {
  return `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
}

export function bonjeonUrl(): string {
  return "https://rank-village.vercel.app/";
}

export function kakaoOpenChatUrl(): string {
  return "https://open.kakao.com/o/skqexu3i";
}
