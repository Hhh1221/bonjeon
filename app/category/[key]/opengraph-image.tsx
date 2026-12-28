import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "카테고리 AI 언급 순위 · 출처: GenRank.com";

export default async function OpenGraphImage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return paperOg(`${key} 순위`, "GenRank.com 언급 기록 · 출처: GenRank.com");
}
