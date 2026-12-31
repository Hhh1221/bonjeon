import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "창업비 업다운 · 실제 창업비가 기준보다 비싼지 맞힙니다 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("창업비 업다운", "실제 창업비가 기준보다 비싼지 맞힙니다 · 출처: GenRank.com");
}
