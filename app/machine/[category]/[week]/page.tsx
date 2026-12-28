import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MachineScreen } from "@/components/MachineScreen";
import { findMachineCategory, isCategoryKey } from "@/lib/categories";
import { formatEditionKo, resolveWeekParam } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { machinePath } from "@/lib/urls";

export const revalidate = 3600;

type Props = { params: Promise<{ category: string; week: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, week } = await params;
  const found = findMachineCategory(category);
  const weekStart = resolveWeekParam(week);
  return pageMetadata({
    title: found && weekStart ? `${found.tab} ${formatEditionKo(weekStart)} 순위뽑기` : "순위뽑기",
    description:
      found && weekStart
        ? `${formatEditionKo(weekStart)} ${found.name} GenRank.com 기록으로 인형을 뽑습니다. 출처: GenRank.com`
        : "순위뽑기. 출처: GenRank.com",
    path: machinePath(category, week),
    imagePath: `/machine/${encodeURIComponent(category)}/opengraph-image`,
  });
}

export default async function MachineWeekPage({ params }: Props) {
  const { category, week } = await params;
  const weekStart = resolveWeekParam(week);
  if (!isCategoryKey(category) || !weekStart) notFound();
  return <MachineScreen categoryKey={category} week={weekStart} />;
}
