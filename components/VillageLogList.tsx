"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { isCategoryKey } from "@/lib/categories";
import {
  clearVillageLog,
  rankDeltaLabel,
  readVillageLog,
  rewriteVillageLogCategories,
  VILLAGE_LOG_EVENT,
  type VillageLogItem,
} from "@/lib/villageLog";
import { genrankBrandUrl } from "@/lib/urls";

interface LiveRank {
  id: string;
  rank: number;
  previousRank: number | null;
}

type LogFilter = "all" | "moved" | "bonjeon";

const RANK_SYNC_LIMIT = 24;

function sameLog(left: VillageLogItem[], right: VillageLogItem[]) {
  if (left.length !== right.length) return false;
  return left.every((item, index) => {
    const other = right[index];
    return (
      item.category === other.category &&
      item.brandId === other.brandId &&
      item.savedRank === other.savedRank &&
      item.savedAt === other.savedAt &&
      item.brandName === other.brandName
    );
  });
}

function readLogSafe() {
  try {
    return readVillageLog();
  } catch {
    return [] as VillageLogItem[];
  }
}

export function VillageLogList({ onClose }: { onClose?: () => void }) {
  const [items, setItems] = useState<VillageLogItem[]>(readLogSafe);
  const [live, setLive] = useState<Record<string, LiveRank>>({});
  const [bonjeonIds, setBonjeonIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<LogFilter>("all");
  const [visible, setVisible] = useState(10);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const refresh = () => {
      const next = readLogSafe();
      setItems((prev) => (sameLog(prev, next) ? prev : next));
    };
    window.addEventListener(VILLAGE_LOG_EVENT, refresh);

    async function syncOnce() {
      let next = readLogSafe();
      if (!cancelled) setItems((prev) => (sameLog(prev, next) ? prev : next));

      try {
        const response = await fetch("/api/village-categories", { signal: controller.signal });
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
      setItems((prev) => (sameLog(prev, next) ? prev : next));

      const categories = [...new Set(next.map((item) => item.category).filter((key) => isCategoryKey(key)))].slice(0, RANK_SYNC_LIMIT);

      const bonjeonTask = fetch("/api/village-bonjeon", { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) return [] as string[];
          const data = (await response.json()) as { ok?: boolean; ids?: string[] };
          return data.ok ? data.ids || [] : [];
        })
        .catch(() => [] as string[]);

      const rankTasks = categories.map(async (category) => {
        try {
          const response = await fetch(`/api/village-ranks?category=${encodeURIComponent(category)}`, { signal: controller.signal });
          if (!response.ok) return [category, [] as LiveRank[]] as const;
          const data = (await response.json()) as { ok?: boolean; rankings?: LiveRank[] };
          return [category, data.ok ? data.rankings || [] : []] as const;
        } catch {
          return [category, [] as LiveRank[]] as const;
        }
      });

      const [ids, rankGroups] = await Promise.all([bonjeonTask, Promise.all(rankTasks)]);
      if (cancelled) return;
      setBonjeonIds(new Set(ids));
      const map: Record<string, LiveRank> = {};
      for (const [category, rankings] of rankGroups) {
        for (const row of rankings) {
          if (!row?.id || !Number.isFinite(row.rank)) continue;
          map[`${category}:${row.id}`] = row;
        }
      }
      setLive(map);
    }

    void syncOnce();
    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener(VILLAGE_LOG_EVENT, refresh);
    };
  }, []);

  const rows = useMemo(() => {
    return items.filter((item) => {
      const current = live[`${item.category}:${item.brandId}`];
      if (filter === "moved") {
        if (!current || current.previousRank == null) return false;
        return current.previousRank !== current.rank;
      }
      if (filter === "bonjeon") return bonjeonIds.has(item.brandId);
      return true;
    });
  }, [bonjeonIds, filter, items, live]);

  const shown = rows.slice(0, visible);

  return (
    <div className="log-panel">
      <div className="log-sticky">
        <h2>내 기록 {items.length}곳</h2>
        {onClose ? (
          <button className="modal-x" type="button" aria-label="닫기" onClick={onClose}>
            X
          </button>
        ) : null}
        <div className="log-filters">
          {(
            [
              ["all", "전체"],
              ["moved", "순위 변동"],
              ["bonjeon", "본전 가능"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} className={`log-filter${filter === id ? " on" : ""}`} type="button" onClick={() => { setFilter(id); setVisible(10); }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="log-scroll">
        {!items.length ? <p className="log-empty">아직 저장된 브랜드가 없습니다.</p> : null}
        {items.length && !rows.length ? <p className="log-empty">이 조건에 맞는 브랜드가 없습니다.</p> : null}

        {shown.length ? (
          <ul className="log-rows">
            {shown.map((item) => {
              const current = live[`${item.category}:${item.brandId}`];
              const rank = current?.rank ?? item.savedRank;
              const delta = current ? rankDeltaLabel(current.previousRank, current.rank) : "";
              return (
                <li key={`${item.category}:${item.brandId}`}>
                  <span className="log-name">
                    {item.brandName}
                    <GenrankOut href={genrankBrandUrl(item.brandId)} label={`${item.brandName} GenRank.com 페이지`} />
                  </span>
                  <span className="log-rank">{rank}위</span>
                  <span className="log-delta">{delta}</span>
                  {bonjeonIds.has(item.brandId) ? (
                    <Link className="log-bonjeon" href="/bonjeon">
                      본전 →
                    </Link>
                  ) : (
                    <span />
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}

        {rows.length > visible ? (
          <button className="log-more" type="button" onClick={() => setVisible((count) => count + 10)}>
            더 보기
          </button>
        ) : null}

        {items.length ? (
          <button
            className="log-clear"
            type="button"
            onClick={() => {
              clearVillageLog();
              setItems([]);
              setLive({});
              setVisible(10);
            }}
          >
            기록 비우기
          </button>
        ) : null}
      </div>
    </div>
  );
}
