import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "순위뽑기 · AI 언급이 많을수록 무거운 캡슐 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("순위뽑기", "AI 언급이 많을수록 무거운 캡슐 · 출처: GenRank.com");
}
