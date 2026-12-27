import { FTC_CATEGORIES } from "@/lib/ftc";
import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "창업 본전 업종 대조";

export default async function OpenGraphImage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const cat = FTC_CATEGORIES.find((item) => item.key === key);
  return paperOg(cat?.label || "업종 대조", "출처: GenRank.com · 공정거래위원회");
}
