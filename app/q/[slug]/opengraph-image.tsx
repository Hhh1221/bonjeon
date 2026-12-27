import { findQuestion } from "@/lib/questions";
import { paperOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "창업 본전 질문";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const known = findQuestion(decodeURIComponent(slug));
  return paperOg(known?.text || decodeURIComponent(slug), "출처: GenRank.com");
}
