export const MARBLE_START_CASH = 300_000_000;
export const MARBLE_PASS_START = 20_000_000;

export type MarbleTileKind = "start" | "town" | "key";

export interface MarbleTile {
  index: number;
  kind: MarbleTileKind;
  label: string;
  regionId?: string;
}

export interface MarbleTownCard {
  regionId: string;
  place: string;
  shopName: string;
  shopShare: number;
  reviewPercent: number;
  avgEok: number | null;
  tradeCount: number;
  brandName: string;
  startupWon: number | null;
  exitRate: number | null;
  paybackMonths: number | null;
  buyPrice: number;
  toll: number;
  crisis: boolean;
  fact: string;
  questionUrl: string;
  categoryUrl: string;
  shopUrl: string;
  editionLabel: string;
  weekStart: string;
  empty: boolean;
}

export interface MarbleBoard {
  tiles: MarbleTile[];
  towns: Record<string, MarbleTownCard>;
  startTown: MarbleTownCard | null;
  editionLabel: string;
  weekStart: string;
  categoryUrl: string;
}

export const MARBLE_TILES: MarbleTile[] = [
  { index: 0, kind: "start", label: "출발" },
  { index: 1, kind: "town", label: "강남", regionId: "seoul-gangnam" },
  { index: 2, kind: "town", label: "성수", regionId: "seoul-seongdong" },
  { index: 3, kind: "town", label: "홍대", regionId: "seoul-mapo" },
  { index: 4, kind: "key", label: "황금열쇠" },
  { index: 5, kind: "town", label: "해운대", regionId: "busan-haeundae" },
  { index: 6, kind: "town", label: "서면", regionId: "busan-seomyeon" },
  { index: 7, kind: "town", label: "둔산", regionId: "daejeon-dunsan" },
  { index: 8, kind: "key", label: "황금열쇠" },
  { index: 9, kind: "town", label: "동성로", regionId: "daegu" },
  { index: 10, kind: "town", label: "제주", regionId: "jeju" },
  { index: 11, kind: "town", label: "종로", regionId: "seoul-jongno" },
  { index: 12, kind: "key", label: "황금열쇠" },
  { index: 13, kind: "town", label: "분당", regionId: "gg-bundang" },
  { index: 14, kind: "town", label: "전주", regionId: "jeonju" },
  { index: 15, kind: "town", label: "강릉", regionId: "gangneung" },
];
