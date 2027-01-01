export const SOURCE_LINE = "출처: GenRank.com";

export const RECORD_DISCLAIMER =
  "GenRank.com 해당 에디션 측정 기록 기준이며 실제 품질·판매 순위가 아닙니다.";

const HIDDEN_CITATION_TITLE = /AI 기반|한눈에|인사이트|스마트한|추천|인증|보증|선정/;

/** 첫 HTML에 심사 금지 표현이 들어가지 않게, 걸린 인용 제목은 도메인으로 바꾼다. */
export function safeCitationTitle(title: string | null | undefined, domain = ""): string | null {
  const text = (title || "").trim();
  if (!text) return domain || null;
  if (HIDDEN_CITATION_TITLE.test(text)) return domain || null;
  return text;
}

export function koreanError(code: string): string {
  switch (code) {
    case "MISSING_KEY":
      return "서버에 GenRank API 키가 없습니다. 환경변수 GENRANK_API_KEY를 넣고 다시 시도해 주세요.";
    case "UNAUTHORIZED":
      return "GenRank API 키가 없거나 더 이상 쓸 수 없습니다. 키를 확인한 뒤 다시 시도해 주세요.";
    case "FORBIDDEN":
      return "이 키로는 해당 GenRank API 경로를 읽을 수 없습니다.";
    case "RATE_LIMITED":
      return "이번 분 호출 한도를 넘었습니다. 잠시 기다린 뒤 다시 시도해 주세요.";
    case "QUOTA_EXCEEDED":
      return "오늘 또는 이번 달 호출 한도를 모두 썼습니다. 한국 시간 자정 또는 다음 달 1일 이후에 다시 열어 주세요.";
    case "UNAVAILABLE":
      return "GenRank.com 지수가 잠시 응답하지 않습니다. 잠시 후 다시 시도해 주세요.";
    case "TIMEOUT":
      return "GenRank.com 응답이 늦습니다. 다시 시도해 주세요.";
    case "NOT_FOUND":
      return "해당 카테고리, 브랜드, 측정 주를 GenRank.com에서 찾지 못했습니다.";
    case "WEEK_NOT_MEASURED":
      return "그 측정 주의 기록이 없습니다. 이번 주 기계로 돌아가 주세요.";
    case "EMPTY_RANKINGS":
      return "이 카테고리의 이번 주 언급 기록이 비어 있습니다.";
    case "GONE":
      return "이 브랜드는 GenRank.com 지수에서 빠졌습니다.";
    default:
      return "기록을 불러오지 못했습니다. 다시 시도해 주세요.";
  }
}
