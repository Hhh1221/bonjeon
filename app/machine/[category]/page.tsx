import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MachineScreen } from "@/components/MachineScreen";
import { findMachineCategory, isCategoryKey } from "@/lib/categories";
import { pageMetadata } from "@/lib/seo";
import { machinePath } from "@/lib/urls";

export const revalidate = 3600;

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const found = findMachineCategory(category);
  return pageMetadata({
    title: found ? `${found.tab} 순위뽑기` : "순위뽑기",
    description: found
      ? `${found.name} GenRank.com 언급 기록으로 인형을 뽑는 기계입니다. 출처: GenRank.com`
      : "순위뽑기. 출처: GenRank.com",
    path: machinePath(category),
    imagePath: `/machine/${encodeURIComponent(category)}/opengraph-image`,
  });
}

export default async function MachineCategoryPage({ params }: Props) {
  const { category } = await params;
  if (!isCategoryKey(category)) notFound();
  return <MachineScreen categoryKey={category} />;
}
