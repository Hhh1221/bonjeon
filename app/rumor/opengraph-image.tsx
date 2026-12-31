import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "AI 소문방 · AI가 읽은 인용 출처 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("AI 소문방", "AI가 읽은 인용 출처 · 출처: GenRank.com");
}
