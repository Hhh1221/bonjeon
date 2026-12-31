import type { Metadata } from "next";
import { GapBoard } from "@/components/GapBoard";
import { DEFAULT_CATEGORY, MACHINE_CATEGORIES } from "@/lib/categories";
import { loadGap } from "@/lib/gap";
import { loadCatalog } from "@/lib/machine";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "AI 1위의 배신",
  description: "AI 순위와 실제 폐점·본전이 얼마나 다른지 업종마다 맞대 봅니다. GenRank.com 순위와 공정위 공시로 계산합니다. 출처: GenRank.com",
  path: "/gap",
  imagePath: "/gap/opengraph-image",
});

export default async function GapPage() {
  const [loaded, catalog] = await Promise.all([loadGap(DEFAULT_CATEGORY), loadCatalog(true)]);
  const categories = (catalog.length ? catalog : MACHINE_CATEGORIES).map(({ key, name }) => ({ key, name }));
  return <GapBoard initial={loaded.ok ? loaded.data : null} initialNote={loaded.ok ? "" : loaded.message} categories={categories} />;
}
