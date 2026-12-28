import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "순위뽑기 브랜드 기록 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("브랜드 기록", "순위뽑기 · 출처: GenRank.com");
}
