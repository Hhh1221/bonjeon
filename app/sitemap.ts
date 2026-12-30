import type { MetadataRoute } from "next";
import { MACHINE_CATEGORIES } from "@/lib/categories";
import { getCategoryQuestions, getRankings, latestCompletedWeekStart } from "@/lib/genrank";
import { brandPath, categoryPath, machinePath, questionPath, siteUrl } from "@/lib/urls";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const latest = await latestCompletedWeekStart();
  const week = latest.ok ? latest.data : null;
  const entries: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/vs`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/bonjeon`, changeFrequency: "weekly", priority: 0.8 },
    ...MACHINE_CATEGORIES.map((item) => ({
      url: `${base}${machinePath(item.key)}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...MACHINE_CATEGORIES.map((item) => ({
      url: `${base}${categoryPath(item.key)}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];

  const questionResults = await Promise.allSettled(MACHINE_CATEGORIES.map((item) => getCategoryQuestions(item.key)));
  const seenQuestions = new Set<string>();
  for (const result of questionResults) {
    if (result.status !== "fulfilled" || !result.value.ok) continue;
    for (const question of result.value.data.questions) {
      if (!question.slug || seenQuestions.has(question.slug)) continue;
      seenQuestions.add(question.slug);
      entries.push({
        url: `${base}${questionPath(question.slug)}`,
        changeFrequency: "weekly",
        priority: 0.5,
      });
    }
  }

  if (week) {
    const rankingResults = await Promise.allSettled(MACHINE_CATEGORIES.map((item) => getRankings(item.key, week)));
    MACHINE_CATEGORIES.forEach((item, index) => {
      entries.push({
        url: `${base}${machinePath(item.key, week)}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
      const rankings = rankingResults[index];
      if (rankings.status !== "fulfilled" || !rankings.value.ok) return;
      for (const row of rankings.value.data.rankings.slice(0, 8)) {
        entries.push({
          url: `${base}${brandPath(row.id)}`,
          changeFrequency: "weekly",
          priority: 0.5,
        });
      }
    });
  }
  return entries;
}
