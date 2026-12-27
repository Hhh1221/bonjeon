import { findBrand } from "@/lib/ftc";
import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "창업 본전 브랜드 대조";

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const brand = findBrand(decodeURIComponent(id));
  return paperOg(brand?.genrankName || "브랜드 대조", "출처: GenRank.com · 공정거래위원회");
}
