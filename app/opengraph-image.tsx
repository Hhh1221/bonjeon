import { contestOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "AI가 많이 부를수록 무거워서 미끄러집니다 · 순위뽑기 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return contestOg();
}
