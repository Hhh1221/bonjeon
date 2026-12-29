"use client";

import { useEffect, useState } from "react";
import { GenrankOut } from "@/components/GenrankOut";
import { isCategoryKey } from "@/lib/categories";
import { rankDeltaLabel, readVillageLog, rewriteVillageLogCategories, type VillageLogItem } from "@/lib/villageLog";
import { genrankBrandUrl } from "@/lib/urls";

interface LiveRank {
  id: string;
  rank: number;
  previousRank: number | null;
}

export function VillageLogList() {
  const [items, setItems] = useState<VillageLogItem[]>([]);
  const [live, setLive] = useState<Record<string, LiveRank>>({});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      let next = readVillageLog();
      try {
        const response = await fetch("/api/village-categories");
        if (response.ok) {
          const data = (await response.json()) as { ok?: boolean; categories?: Array<{ key: string; name: string }> };
          if (data.ok && data.categories?.length) {
            const aliases: Record<string, string> = {};
            for (const item of data.categories) aliases[item.name] = item.key;
            next = rewriteVillageLogCategories(aliases);
          }
        }
      } catch {
        /* keep local labels if the category list is unavailable */
      }
      if (cancelled) return;
      setItems(next);

      const categories = [...new Set(next.map((item) => item.category).filter((key) => isCategoryKey(key)))];
      const map: Record<string, LiveRank> = {};
      for (const category of categories) {
        try {
          const response = await fetch(`/api/village-ranks?category=${encodeURIComponent(category)}`);
          if (!response.ok) continue;
          const data = (await response.json()) as { ok?: boolean; rankings?: LiveRank[] };
          if (!data.ok) continue;
          for (const row of data.rankings || []) map[`${category}:${row.id}`] = row;
        } catch {
          /* leave that category waiting */
        }
        if (cancelled) return;
        setLive({ ...map });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!items.length) return <p>아직 저장된 브랜드가 없습니다.</p>;

  return (
    <ul className="dex-list">
      {items.map((item) => {
        const current = live[`${item.category}:${item.brandId}`];
        return (
          <li key={`${item.category}:${item.brandId}`}>
            {item.brandName} · 저장 {item.savedRank}위
            <GenrankOut href={genrankBrandUrl(item.brandId)} label={`${item.brandName} GenRank.com 페이지`} />
            {current ? ` · 이번 주 ${current.rank}위 · 저장 당시 대비 ${rankDeltaLabel(item.savedRank, current.rank)} · 지난주 대비 ${rankDeltaLabel(current.previousRank, current.rank)}` : " · 이번 주 순위 기록을 기다리는 중"}
          </li>
        );
      })}
    </ul>
  );
}
