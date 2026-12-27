import { formatEditionKo } from "./dates";

export const SOURCE_LINE = "출처: GenRank.com";

export const RECORD_DISCLAIMER =
  "해당 에디션에 측정된 기록 기준(실제 제휴·품질 순위 아님)";

export function categoryName(nameKo: string | null | undefined, nameEn: string): string {
  return nameKo?.trim() || nameEn;
}

export function rankSentence(category: string, rank: number, weekStart: string): string {
  return `${category} GenRank.com ${rank}위(${formatEditionKo(weekStart)} 에디션)`;
}

export function koreanError(code: string, fallback?: string): string {
  switch (code) {
    case "MISSING_KEY":
      return "서버에 GenRank API 키가 없습니다. 환경변수 GENRANK_API_KEY를 넣고 다시 시도해 주세요.";
    case "UNAUTHORIZED":
      return "GenRank API 키가 없거나 더 이상 쓸 수 없습니다. 키를 확인한 뒤 다시 시도해 주세요.";
    case "FORBIDDEN":
      return "이 키로는 해당 GenRank API 경로를 읽을 수 없습니다.";
    case "RATE_LIMITED":
      return "이번 분 호출 한도를 넘었습니다. 안내된 시간만큼 기다린 뒤 다시 시도해 주세요.";
    case "QUOTA_EXCEEDED":
      return "오늘 또는 이번 달 호출 한도를 모두 썼습니다. 한국 시간 자정 또는 다음 달 1일 이후에 다시 열어 주세요.";
    case "UNAVAILABLE":
      return "GenRank.com 지수가 잠시 응답하지 않습니다. 잠시 후 다시 시도해 주세요.";
    case "NOT_FOUND":
      return "해당 카테고리, 브랜드, 측정 주를 GenRank.com에서 찾지 못했습니다.";
    case "WEEK_NOT_MEASURED":
      return "그 측정 주의 기록이 없습니다. 이번 주 대조 화면으로 돌아가 주세요.";
    case "GONE":
      return "이 브랜드는 GenRank.com 지수에서 빠졌습니다.";
    case "UNKNOWN_REGION":
      return "선택한 지역을 GenRank.com 지역 목록에서 찾지 못했습니다.";
    case "EMPTY_GRAPH":
      return "이 카테고리의 동시 언급 기록이 부족합니다.";
    case "EMPTY_RANKINGS":
      return "이 카테고리의 언급 기록이 비어 있습니다.";
    case "TIMEOUT":
      return "GenRank.com 응답이 늦어 기록을 다 불러오지 못했습니다. 다시 시도해 주세요.";
    case "VALIDATION_ERROR":
      return "요청 값이 올바르지 않습니다. 다시 시도해 주세요.";
    default:
      return fallback || "기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
}
