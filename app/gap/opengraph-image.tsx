import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "AI 1위의 배신 · AI 순위와 실제 폐점·본전 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("AI 1위의 배신", "AI 순위와 실제 폐점·본전 · 출처: GenRank.com");
}
