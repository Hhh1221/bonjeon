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

export function bonjeonUrl(): string {
  return "https://rank-village.vercel.app/";
}

export function kakaoOpenChatUrl(): string {
  return "https://open.kakao.com/o/skqexu3i";
}
