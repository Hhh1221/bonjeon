export interface Booth {
  id: "local" | "marble" | "auction" | "claw" | "vs" | "roulette" | "updown" | "gap" | "rumor" | "bonjeon";
  href: "/" | "/marble" | "/auction" | "/claw" | "/vs" | "/roulette" | "/updown" | "/gap" | "/rumor" | "/bonjeon";
  name: string;
  summary: string;
}

/** 최종 5탭 내비게이션. */
export const BOOTHS: Booth[] = [
  {
    id: "local",
    href: "/",
    name: "AI 지오게서",
    summary: "가게 이름, 날씨, 집값, 풍경 사진으로 숨겨진 동네를 맞혀 보세요.",
  },
  {
    id: "marble",
    href: "/marble",
    name: "AI 부루마블",
    summary: "주사위를 굴려 동네에 도착하면 가게·집값·창업 기록을 보고 땅을 고릅니다.",
  },
  {
    id: "auction",
    href: "/auction",
    name: "블라인드 경매장",
    summary: "이름을 가린 매물의 순위와 출처만 보고 입찰한 뒤 실제 창업비를 엽니다.",
  },
  {
    id: "claw",
    href: "/claw",
    name: "순위뽑기",
    summary: "AI가 많이 부른 1위는 묵직해서 집게에서 자꾸 미끄러집니다.",
  },
  {
    id: "bonjeon",
    href: "/bonjeon",
    name: "창업 본전",
    summary: "문 닫은 가게보다 남에게 넘긴 가게가 몇 배나 많은지 열어보세요.",
  },
];

const HIDDEN_BOOTHS: Booth[] = [
  {
    id: "vs",
    href: "/vs",
    name: "순위 대결",
    summary: "둘 중 AI 6곳이 더 많이 부르는 곳, 딱 하나만 눌러보세요.",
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
  {
    id: "gap",
    href: "/gap",
    name: "AI 1위, 실제로는?",
    summary: "AI 순위와 실제 폐점·본전이 얼마나 다른지 업종별로 비교해 보세요.",
  },
  {
    id: "rumor",
    href: "/rumor",
    name: "AI 소문방",
    summary: "AI가 뭘 읽고 1위로 뽑았는지, 내 매장 출처가 얼마나 남았는지 봅니다.",
  },
];

export function boothForPath(path: string): Booth {
  const hit = [...BOOTHS, ...HIDDEN_BOOTHS].find((item) => item.href !== "/" && path.startsWith(item.href));
  return hit || BOOTHS[0];
}
