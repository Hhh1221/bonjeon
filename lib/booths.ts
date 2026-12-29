export interface Booth {
  id: "claw" | "vs" | "bonjeon";
  href: "/" | "/vs" | "/bonjeon";
  name: string;
  summary: string;
}

export const BOOTHS: Booth[] = [
  {
    id: "claw",
    href: "/",
    name: "순위뽑기",
    summary: "AI 언급이 많을수록 무거워지는 캡슐 뽑기",
  },
  {
    id: "vs",
    href: "/vs",
    name: "순위 대결",
    summary: "두 브랜드 중 6개 AI가 더 많이 말한 곳 맞히기",
  },
  {
    id: "bonjeon",
    href: "/bonjeon",
    name: "창업 본전",
    summary: "가맹 계약 전 폐점·양도양수·본전 계산",
  },
];

export function boothForPath(path: string): Booth {
  if (path.startsWith("/bonjeon")) return BOOTHS[2];
  if (path.startsWith("/vs")) return BOOTHS[1];
  return BOOTHS[0];
}
