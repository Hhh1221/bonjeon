export interface Booth {
  id: "claw" | "vs" | "gap" | "rumor" | "bonjeon" | "roulette" | "updown";
  href: "/" | "/vs" | "/gap" | "/rumor" | "/bonjeon" | "/roulette" | "/updown";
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
    id: "gap",
    href: "/gap",
    name: "AI 1위의 배신",
    summary: "AI 순위와 실제 폐점·본전이 얼마나 다른지, 업종마다 직접 까봅니다.",
  },
  {
    id: "rumor",
    href: "/rumor",
    name: "AI 소문방",
    summary: "AI가 뭘 읽고 1위로 뽑았는지, 내 매장 출처가 얼마나 남았는지 봅니다.",
  },
  {
    id: "bonjeon",
    href: "/bonjeon",
    name: "창업 본전",
    summary: "문 닫은 가게보다 남에게 넘긴 가게가 몇 배나 많은지 열어보세요.",
  },
  {
    id: "roulette",
    href: "/roulette",
    name: "내 예산 룰렛",
    summary: "내 예산을 고르고 룰렛을 돌리면 AI 브랜드 창업 영수증이 바로 출력됩니다.",
  },
  {
    id: "updown",
    href: "/updown",
    name: "창업비 업다운",
    summary: "AI가 많이 부른 브랜드의 실제 창업비가 기준보다 비싼지 싼지 맞히는 연속 콤보 게임입니다.",
  },
];

export function boothForPath(path: string): Booth {
  if (path.startsWith("/roulette")) return BOOTHS[5];
  if (path.startsWith("/updown")) return BOOTHS[6];
  if (path.startsWith("/gap")) return BOOTHS[2];
  if (path.startsWith("/rumor")) return BOOTHS[3];
  if (path.startsWith("/bonjeon")) return BOOTHS[4];
  if (path.startsWith("/vs")) return BOOTHS[1];
  return BOOTHS[0];
}
