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
import { bonjeonPath, genrankBrandUrl } from "@/lib/urls";

interface LiveRank {
  id: string;
  rank: number;
  previousRank: number | null;
}

type LogFilter = "all" | "moved" | "bonjeon";

const RANK_SYNC_LIMIT = 12;
const SYNC_DELAY_MS = 600;
const RANK_KEEP_MS = 10 * 60 * 1000;

// 창을 여러 번 열어도 같은 카테고리는 한 번만 묻는다. 실패도 기억해 두고 되풀이하지 않는다.
const rankMemo = new Map<string, { at: number; rows: LiveRank[] }>();
let bonjeonIdsMemo: string[] | null = null;
let aliasesAsked = false;

function memoRanks(category: string) {
  const found = rankMemo.get(category);
  return found && Date.now() - found.at < RANK_KEEP_MS ? found.rows : null;
}

function liveMap(categories: string[]) {
  const map: Record<string, LiveRank> = {};
  for (const category of categories) {
    for (const row of memoRanks(category) || []) {
      if (row?.id && Number.isFinite(row.rank)) map[`${category}:${row.id}`] = row;
    }
  }
  return map;
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  try {
    const response = await fetch(url, { signal });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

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

    /** 저장된 기록은 이미 화면에 있다. 여기서는 현재 순위만 뒤에서 하나씩 덧붙인다. */
    async function syncOnce() {
      let next = readLogSafe();
      if (!next.length) return;

      if (!aliasesAsked && next.some((item) => !isCategoryKey(item.category))) {
        const data = await getJson<{ categories?: Array<{ key: string; name: string }> }>("/api/village-categories", controller.signal);
        if (cancelled) return;
        aliasesAsked = true;
        if (Array.isArray(data?.categories) && data.categories.length) {
          next = rewriteVillageLogCategories(Object.fromEntries(data.categories.map((item) => [item.name, item.key])));
          setItems((prev) => (sameLog(prev, next) ? prev : next));
        }
      }

      if (!bonjeonIdsMemo) {
        const data = await getJson<{ ids?: string[] }>("/api/village-bonjeon", controller.signal);
        if (cancelled) return;
        if (Array.isArray(data?.ids)) bonjeonIdsMemo = data.ids;
      }
      if (bonjeonIdsMemo) setBonjeonIds(new Set(bonjeonIdsMemo));

      const categories = [...new Set(next.map((item) => item.category).filter(isCategoryKey))].slice(0, RANK_SYNC_LIMIT);
      setLive(liveMap(categories));
      for (const category of categories) {
        if (memoRanks(category)) continue;
        const data = await getJson<{ rankings?: LiveRank[] }>(`/api/village-ranks?category=${encodeURIComponent(category)}`, controller.signal);
        if (cancelled) return;
        rankMemo.set(category, { at: Date.now(), rows: Array.isArray(data?.rankings) ? data.rankings : [] });
        setLive(liveMap(categories));
      }
    }

    const timer = window.setTimeout(() => void syncOnce().catch(() => undefined), SYNC_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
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
        <p className="log-lead">매주 새 에디션이 올라오면 저장한 브랜드의 순위 변동을 다시 확인하는 계약 전 확인 기록입니다.</p>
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
        {!items.length ? (
          <div className="log-empty empty-note">
            <p>아직 저장된 브랜드가 없습니다. 순위뽑기에서 뽑거나 순위 대결에서 고르면 여기에 자동으로 남습니다.</p>
            <Link className="soft-btn" href="/claw" onClick={onClose}>
              순위뽑기로 돌아가기
            </Link>
          </div>
        ) : null}
        {items.length && !rows.length ? (
          <div className="log-empty empty-note">
            <p>
              {filter === "moved"
                ? "저장한 브랜드 중 지난주와 순위가 달라진 곳이 아직 없습니다. 다음 에디션이 올라오면 다시 확인해 주세요."
                : "저장한 브랜드 중 공정위 공시와 맞춰 본전을 볼 수 있는 곳이 아직 없습니다."}
            </p>
            <button className="soft-btn" type="button" onClick={() => setFilter("all")}>
              전체 기록으로 돌아가기
            </button>
          </div>
        ) : null}

        {shown.length ? (
          <ul className="log-rows">
            {shown.map((item) => {
              const current = live[`${item.category}:${item.brandId}`];
              const rank = current?.rank ?? item.savedRank;
              const delta = current ? rankDeltaLabel(current.previousRank, current.rank) : "";
              return (
                <li key={`${item.category}:${item.brandId}`}>
                  <span className="log-name">
                    <span>{item.brandName}</span>
                    <GenrankOut short href={genrankBrandUrl(item.brandId)} label={`${item.brandName} GenRank.com 페이지`} />
                  </span>
                  <span className="log-rank">{rank}위</span>
                  <span className="log-delta">{delta}</span>
                  {bonjeonIds.has(item.brandId) ? (
                    <Link className="log-bonjeon" href={bonjeonPath(item.brandId)} aria-label={`${item.brandName} 본전·폐점 대조하기`} onClick={onClose}>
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
