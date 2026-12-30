import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "순위 대결 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("순위 대결", "두 브랜드 중 AI가 더 많이 부른 곳을 고릅니다 · 출처: GenRank.com");
}
