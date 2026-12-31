import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "내 예산 룰렛 · 예산을 고르고 창업 영수증을 받습니다 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("내 예산 룰렛", "예산을 고르고 창업 영수증을 받습니다 · 출처: GenRank.com");
}
