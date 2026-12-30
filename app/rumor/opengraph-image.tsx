import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "AI 소문방 · AI 인용 출처와 실제 폐점·본전 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return paperOg("AI 소문방", "AI가 읽은 출처와 실제 폐점·본전 · 출처: GenRank.com");
}
