/** 천만 원. 공정위 창업비 단위는 천 원이라 10,000이 천만 원이다. */
const CHEONMAN = 10_000;

export const BUDGETS = [
  { thousand: 50_000, label: "5,000만 원" },
  { thousand: 100_000, label: "1억 원" },
  { thousand: 200_000, label: "2억 원" },
  { thousand: 300_000, label: "3억 원" },
] as const;

export interface GameBrand {
  id: string;
  name: string;
  categoryKey: string;
  categoryName: string;
  rank: number;
  genrankUrl: string;
  startupThousand: number;
  months: number;
  exitRate: number;
  closed: number;
  nameChanged: number;
  franchiseCount: number;
  year: number;
}

export interface GamePayload {
  weekStart: string;
  editionLabel: string;
  brands: GameBrand[];
  staleAt?: string;
}

export function manWon(thousand: number) {
  return `${Math.round(thousand / 10).toLocaleString("ko-KR")}만 원`;
}

export function budgetLine(startupThousand: number, budgetThousand: number) {
  const gap = budgetThousand - startupThousand;
  if (gap >= 0) return `예산 안에 가능 · 남는 돈 ${manWon(gap)}`;
  return `예산 초과 · ${manWon(-gap)} 부족`;
}

/** 실제 창업비와 겹치지 않는 천만 원 단위 기준. */
export function updownLine(startupThousand: number) {
  let line = Math.round(startupThousand / CHEONMAN) * CHEONMAN;
  if (line <= 0) line = CHEONMAN;
  if (line === startupThousand) line += startupThousand >= CHEONMAN ? -CHEONMAN : CHEONMAN;
  if (line <= 0 || line === startupThousand) line = startupThousand + CHEONMAN;
  return line;
}

export function lineLabel(thousand: number) {
  const man = Math.round(thousand / 10);
  const eok = Math.floor(man / 10_000);
  const rest = man % 10_000;
  if (eok && rest) return `${eok}억 ${rest.toLocaleString("ko-KR")}만 원`;
  if (eok) return `${eok}억 원`;
  return `${man.toLocaleString("ko-KR")}만 원`;
}

export function pickIndex(seed: string, size: number) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  return size ? (hash >>> 0) % size : 0;
}
