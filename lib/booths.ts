export interface Booth {
  id: "claw" | "vs" | "bonjeon" | "rumor";
  href: "/" | "/vs" | "/bonjeon" | "/rumor";
  name: string;
  summary: string;
}

export const BOOTHS: Booth[] = [
  {
    id: "claw",
    href: "/",
    name: "순위뽑기",
    summary: "AI가 많이 부른 1위는 묵직해서 집게에서 자꾸 미끄러집니다.",
  },
  {
    id: "vs",
    href: "/vs",
    name: "순위 대결",
    summary: "둘 중 AI 6곳이 더 많이 부르는 곳, 딱 하나만 눌러보세요.",
  },
  {
    id: "bonjeon",
    href: "/bonjeon",
    name: "창업 본전",
    summary: "문 닫은 가게보다 남에게 넘긴 가게가 몇 배나 많은지 열어보세요.",
  },
  {
    id: "rumor",
    href: "/rumor",
    name: "AI 소문방",
    summary: "AI가 뭘 읽고 1위로 뽑았는지, 실제 폐점·본전과 얼마나 다른지 까봅니다.",
  },
];

export function boothForPath(path: string): Booth {
  if (path.startsWith("/rumor")) return BOOTHS[3];
  if (path.startsWith("/bonjeon")) return BOOTHS[2];
  if (path.startsWith("/vs")) return BOOTHS[1];
  return BOOTHS[0];
}
