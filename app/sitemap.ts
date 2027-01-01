import type { MetadataRoute } from "next";
import known from "@/data/sitemap-paths.json";
import { MACHINE_CATEGORIES } from "@/lib/categories";
import { latestCompletedWeekStart } from "@/lib/genrank";
import { within } from "@/lib/machine";
import { brandPath, categoryPath, machinePath, questionPath, siteUrl } from "@/lib/urls";

export const revalidate = 3600;

/** 최신 주차를 기다리는 최대 시간. 넘으면 저장해 둔 주차를 쓴다. */
const WEEK_WAIT_MS = 2500;

/**
 * 질문·브랜드 주소는 data/sitemap-paths.json의 고정 목록을 쓴다.
 * 카테고리마다 외부 API를 부르면 분당 호출 줄에 걸려 빌드의 60초 제한을 넘는다.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const latest = await within(latestCompletedWeekStart(true), WEEK_WAIT_MS);
  const week = latest?.ok ? latest.data : known.weekStart;

  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${base}${path}`,
    changeFrequency: "weekly",
    priority,
  });

  return [
    entry("", 1),
    entry("/marble", 0.9),
    entry("/auction", 0.9),
    entry("/claw", 0.9),
    entry("/vs", 0.9),
    entry("/roulette", 0.7),
    entry("/updown", 0.7),
    entry("/gap", 0.8),
    entry("/rumor", 0.8),
    entry("/bonjeon", 0.8),
    ...MACHINE_CATEGORIES.map((item) => entry(machinePath(item.key), 0.8)),
    ...MACHINE_CATEGORIES.map((item) => entry(categoryPath(item.key), 0.6)),
    ...known.questions.map((slug) => entry(questionPath(slug), 0.5)),
    ...MACHINE_CATEGORIES.map((item) => entry(machinePath(item.key, week), 0.6)),
    ...known.brands.map((id) => entry(brandPath(id), 0.5)),
  ];
}
