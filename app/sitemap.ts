import type { MetadataRoute } from "next";
import { FTC_CATEGORIES, FTC_DATA } from "@/lib/ftc";
import { KNOWN_QUESTIONS } from "@/lib/questions";
import { brandPath, categoryPath, questionPath, siteUrl } from "@/lib/urls";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const entries: MetadataRoute.Sitemap = [{ url: base, changeFrequency: "weekly", priority: 1 }];
  for (const cat of FTC_CATEGORIES) {
    entries.push({ url: `${base}${categoryPath(cat.key)}`, changeFrequency: "weekly", priority: 0.8 });
  }
  const seen = new Set<string>();
  for (const brand of FTC_DATA.brands) {
    if (seen.has(brand.genrankId)) continue;
    seen.add(brand.genrankId);
    entries.push({ url: `${base}${brandPath(brand.genrankId)}`, changeFrequency: "weekly", priority: 0.6 });
  }
  for (const question of KNOWN_QUESTIONS) {
    entries.push({ url: `${base}${questionPath(question.slug)}`, changeFrequency: "weekly", priority: 0.5 });
  }
  return entries;
}
