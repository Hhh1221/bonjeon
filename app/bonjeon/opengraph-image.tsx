import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "창업 본전 · AI 순위와 양도양수 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("창업 본전", "AI 순위와 폐점·양도양수 · 출처: GenRank.com");
}
