import { categoryName, t, type Locale, type MessageKey } from "./i18n";
import { leafLabel } from "./leafLabels";
import { leafLabelFor } from "./leafI18n";
import type { LocalBiasPayload } from "./localBias";
import type { VsBrandCard, VsRound } from "./vs";
import { paybackMonths, type BonjeonBrand } from "./bonjeonCalc";
import { findPaybackReversal } from "./discovery";

const BOOTH_NAME: Record<string, MessageKey> = {
  local: "boothLocal",
  marble: "boothMarble",
  auction: "boothAuction",
  claw: "boothMachine",
  vs: "boothVs",
  roulette: "boothRoulette",
  updown: "boothUpdown",
  gap: "boothGap",
  rumor: "boothRumor",
  bonjeon: "boothBonjeon",
};

const BOOTH_SUMMARY: Record<string, MessageKey> = {
  local: "boothLocalSummary",
  marble: "boothMarbleSummary",
  auction: "boothAuctionSummary",
  claw: "boothClawSummary",
  vs: "boothVsSummary",
  roulette: "boothRouletteSummary",
  updown: "boothUpdownSummary",
  gap: "boothGapSummary",
  rumor: "boothRumorSummary",
  bonjeon: "boothBonjeonSummary",
};

const NOTES: Record<string, MessageKey> = {
  "이 지역은 목록에 없습니다. 다른 동네를 골라 주세요.": "errMissingRegion",
  "이 동네에서는 그 업종 기록이 아직 없습니다. 다른 업종을 골라 주세요.": "errMissingLeaf",
  "이 업종의 기록을 받지 못했습니다.": "errBoothFail",
  "이 동네 기록을 받지 못했습니다.": "localFail",
  "이 동네 기록을 받지 못했습니다. 다른 지역을 골라 다시 열어 주세요.": "localFailRetry",
  "이 동네 기록을 받지 못했습니다. 잠시 후 다시 열어 주세요.": "noteLocalLater",
  "이 지역·업종에서는 이번 주 AI가 부른 가게 기록이 없습니다.": "localEmpty",
  "이번 주 순위와 공정위 공시를 맞춘 브랜드가 없습니다.": "rouletteEmpty",
  "이번 주 순위와 공정위 공시를 맞춘 브랜드가 없습니다. 잠시 뒤 다시 시도해 주세요.": "noteRouletteFail",
  "이번 주 기록을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.": "noteWeekFail",
  "다음 문제를 열지 못했습니다. 다시 시도해 주세요.": "vsFail",
  "이 카테고리는 이번 주 측정 기록이 비어 있습니다. 다른 카테고리를 골라 주세요.": "vsEmpty",
  "기록을 불러오지 못했습니다. 다시 시도해 주세요.": "noteFailLoad",
  "서버에 GenRank API 키가 없습니다. 환경변수 GENRANK_API_KEY를 넣고 다시 시도해 주세요.": "errMissingKey",
  "GenRank API 키가 없거나 더 이상 쓸 수 없습니다. 키를 확인한 뒤 다시 시도해 주세요.": "errUnauthorized",
  "이 키로는 해당 GenRank API 경로를 읽을 수 없습니다.": "errForbidden",
  "이번 분 호출 한도를 넘었습니다. 잠시 기다린 뒤 다시 시도해 주세요.": "errRateLimited",
  "오늘 또는 이번 달 호출 한도를 모두 썼습니다. 한국 시간 자정 또는 다음 달 1일 이후에 다시 열어 주세요.": "errQuota",
  "GenRank.com 지수가 잠시 응답하지 않습니다. 잠시 후 다시 시도해 주세요.": "errUnavailable",
  "GenRank.com 응답이 늦습니다. 다시 시도해 주세요.": "errTimeout",
  "해당 카테고리, 브랜드, 측정 주를 GenRank.com에서 찾지 못했습니다.": "errNotFound",
  "그 측정 주의 기록이 없습니다. 이번 주 기계로 돌아가 주세요.": "errWeekNotMeasured",
  "이 카테고리의 이번 주 언급 기록이 비어 있습니다.": "errEmptyRankings",
  "이 브랜드는 GenRank.com 지수에서 빠졌습니다.": "errGone",
  "지역 목록을 받지 못했습니다. 잠시 후 다시 열어 주세요.": "localRegionsFail",
};

const CITE_KIND: Record<string, MessageKey> = {
  블로그: "citeBlog",
  커뮤니티: "citeCommunity",
  "SNS·영상": "citeSocial",
  언론: "citeMedia",
  "지도·목록": "citeDirectory",
  기타: "citeOther",
};

const RUMOR_KIND: Record<string, MessageKey> = {
  blog: "rumorKindBlog",
  community: "rumorKindCommunity",
  social: "rumorKindSocial",
  media: "rumorKindMedia",
  other: "rumorKindOther",
};

export function boothName(locale: Locale, id: string, fallback: string) {
  const key = BOOTH_NAME[id];
  return key ? t(locale, key) : fallback;
}

export function boothSummary(locale: Locale, id: string, fallback: string) {
  const key = BOOTH_SUMMARY[id];
  return key ? t(locale, key) : fallback;
}

export function noteText(locale: Locale, message: string) {
  const key = NOTES[message];
  return key ? t(locale, key) : message;
}

export function citeKindLabel(locale: Locale, label: string) {
  const key = CITE_KIND[label];
  return key ? t(locale, key) : label;
}

const RUMOR_LABEL: Record<string, MessageKey> = {
  블로그: "rumorKindBlog",
  커뮤니티: "rumorKindCommunity",
  "SNS·영상": "rumorKindSocial",
  언론: "rumorKindMedia",
  "기타·공식": "rumorKindOther",
};

export function rumorKindLabel(locale: Locale, kind: string, fallback: string) {
  const key = RUMOR_KIND[kind] || RUMOR_LABEL[fallback] || RUMOR_LABEL[kind];
  return key ? t(locale, key) : fallback;
}

export function uiCategoryName(locale: Locale, key: string, fallback: string) {
  const featured = categoryName(locale, key, fallback);
  if (featured !== fallback) return featured;
  if (leafLabel(key) !== "동네 업종") return leafLabelFor(locale, key);
  return fallback;
}

export function localLeafLabel(locale: Locale, key: string, fallback = "") {
  return leafLabelFor(locale, key) || fallback || t(locale, "localUnknownLeaf");
}

export function citationTitleText(locale: Locale, title: string, domain: string) {
  if (!title || title === "출처 글") return t(locale, "localUntitled");
  return title || domain;
}

export function editionLine(locale: Locale, weekStart: string, fallbackLabel = "") {
  if (weekStart) return t(locale, "vsEdition", { edition: formatDate(locale, weekStart) });
  return fallbackLabel;
}

function formatDate(locale: Locale, weekStart: string) {
  const [y, m, d] = weekStart.split("-").map(Number);
  return t(locale, "editionDate", { y, m, d });
}

export function localDiscoveryText(locale: Locale, data: LocalBiasPayload) {
  const leaf = localLeafLabel(locale, data.leaf, data.leafLabel);
  const top = data.shops.slice(0, 2);
  const vars = {
    region: data.regionName,
    leaf,
    a: top[0]?.name || "",
    b: top[1]?.name || "",
    pct: data.blogReviewPercent,
    n: data.franchiseCount,
    m: data.localCount,
  };
  if (top.length >= 2) return t(locale, "localDiscoverTwo", vars);
  if (top.length === 1) return t(locale, "localDiscoverOne", vars);
  return t(locale, "localDiscoverNone", vars);
}

export function mentionLine(locale: Locale, total: number | null | undefined, hit: number | null | undefined) {
  if (total == null || hit == null) return t(locale, "vsMentionNone");
  return t(locale, "vsMention", { total, hit });
}

export function rankDeltaText(locale: Locale, from: number | null | undefined, to: number | null | undefined) {
  if (from == null || to == null || !Number.isFinite(from) || !Number.isFinite(to)) return t(locale, "vsDeltaNone");
  const delta = from - to;
  if (delta > 0) return `▲${delta}`;
  if (delta < 0) return `▼${Math.abs(delta)}`;
  return t(locale, "vsDeltaSame");
}

export function vsQuestionText(locale: Locale, round: VsRound) {
  if (round.ask === "source") return t(locale, "vsQuestionSource", { name: round.left.name });
  if (round.ask === "mentions") {
    const n = round.left.mentionTotal || round.right.mentionTotal || 6;
    return t(locale, "vsQuestionMentions", { n });
  }
  if (round.ask === "rise") return t(locale, "vsQuestionRise");
  return t(locale, "vsQuestionRank");
}

export function vsFactText(locale: Locale, round: VsRound) {
  if (!round.source) return "";
  const fact = round.source.fact;
  if (fact.includes("블로그")) return t(locale, "vsFactKind", { kind: t(locale, "vsFactBlog") });
  if (fact.includes("커뮤니티")) return t(locale, "vsFactKind", { kind: t(locale, "vsFactCommunity") });
  if (fact.includes("영상") || fact.includes("SNS")) return t(locale, "vsFactKind", { kind: t(locale, "vsFactSocial") });
  if (fact.includes("언론")) return t(locale, "vsFactKind", { kind: t(locale, "vsFactMedia") });
  return t(locale, "vsSourceFact");
}

export function vsReasonLine(locale: Locale, round: VsRound) {
  if (round.source) {
    return t(locale, "vsSourceReason", {
      fact: vsFactText(locale, round),
      answer: round.source.answer,
      answers: round.source.answers,
    });
  }
  const winner = round.winnerId === round.left.id ? round.left : round.winnerId === round.right.id ? round.right : null;
  if (!winner) return t(locale, "vsHardTell");
  if (round.ask === "mentions") return t(locale, "vsWinnerMention", { name: winner.name, mention: mentionLine(locale, winner.mentionTotal, winner.mentionHit) });
  if (round.ask === "rise") return t(locale, "vsWinnerRise", { name: winner.name, delta: rankDeltaText(locale, winner.previousRank, winner.rank) });
  return t(locale, "vsWinnerRank", { name: winner.name, rank: winner.rank });
}

function plainName(name: string) {
  return name.replace(/\s*\([^)]*\)/g, "").trim() || name;
}

function withTopic(locale: Locale, name: string) {
  if (locale !== "ko") return name;
  const code = name.charCodeAt(name.length - 1);
  return `${name}${code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0 ? "은" : "는"}`;
}

function timesText(locale: Locale, ratio: number) {
  const n = ratio >= 3 ? String(Math.round(ratio)) : String(Number(ratio.toFixed(1)));
  return t(locale, "discTimes", { n });
}

function transferClause(locale: Locale, brand: BonjeonBrand) {
  const { closed, nameChanged: moved } = brand;
  if (!closed && !moved) return t(locale, "discTransferNone");
  if (!closed) return t(locale, "discTransferMoved", { moved });
  if (!moved) return t(locale, "discTransferClosed", { closed });
  if (moved / closed >= 1.2) return t(locale, "discTransferMoreMoved", { closed, moved, times: timesText(locale, moved / closed) });
  if (closed / moved >= 1.2) return t(locale, "discTransferMoreClosed", { closed, moved, times: timesText(locale, closed / moved) });
  return t(locale, "discTransferSimilar", { closed, moved });
}

const HOME_MARGIN = 0.15;

export function discoveryText(locale: Locale, brands: BonjeonBrand[], margin = HOME_MARGIN): string | null {
  const found = findPaybackReversal(brands, margin);
  const ranked = brands
    .map((brand) => ({ brand, months: paybackMonths(brand.startupThousand, brand.avgSalesThousand, margin) }))
    .filter((row): row is { brand: BonjeonBrand; months: number } => row.months != null && Number.isFinite(row.months))
    .sort((a, b) => a.brand.rank - b.brand.rank || a.brand.name.localeCompare(b.brand.name, "ko"));
  const lead = found ? found.higherAi : ranked[0]?.brand;
  if (!lead) return null;
  const head = t(locale, "discHead", {
    rank: lead.rank,
    name: withTopic(locale, plainName(lead.name)),
    topic: "",
    clause: transferClause(locale, lead),
  });
  if (found) {
    return t(locale, "discReversal", {
      head,
      rank: found.fasterPayback.rank,
      name: plainName(found.fasterPayback.name),
      months: found.monthGap,
    });
  }
  const months = Math.round(paybackMonths(lead.startupThousand, lead.avgSalesThousand, margin) || 0);
  return t(locale, "discPayback", { head, months });
}

export function vsRevealLine(locale: Locale, brand: VsBrandCard) {
  const prev = brand.previousRank == null ? t(locale, "vsLastNone") : t(locale, "rank", { rank: brand.previousRank });
  return t(locale, "vsRevealLine", {
    rank: brand.rank,
    mention: mentionLine(locale, brand.mentionTotal, brand.mentionHit),
    prev,
    delta: rankDeltaText(locale, brand.previousRank, brand.rank),
  });
}
