import type { Metadata } from "next";
import { RumorBoard } from "@/components/RumorBoard";
import { DEFAULT_CATEGORY, MACHINE_CATEGORIES } from "@/lib/categories";
import { loadCatalog } from "@/lib/machine";
import { loadRumor } from "@/lib/rumor";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "AI 소문방",
  description:
    "AI가 뭘 읽고 1위로 뽑았는지, 실제 폐점·본전과 얼마나 다른지 까봅니다. GenRank.com 인용 출처와 공정위 공시를 맞대 봅니다. 출처: GenRank.com",
  path: "/rumor",
  imagePath: "/rumor/opengraph-image",
});

export default async function RumorPage() {
  const [loaded, catalog] = await Promise.all([loadRumor(DEFAULT_CATEGORY), loadCatalog(true)]);
  const categories = (catalog.length ? catalog : MACHINE_CATEGORIES).map(({ key, name }) => ({ key, name }));
  return <RumorBoard initial={loaded.ok ? loaded.data : null} initialNote={loaded.ok ? "" : loaded.message} categories={categories} />;
}
