import { isCategoryKey, MACHINE_CATEGORIES } from "@/lib/categories";

export const VILLAGE_LOG_KEY = "rankvillage:log:v1";
const LEGACY_DEX_KEY = "ai-claw.dex";

export type VillageLogSource = "claw" | "vs" | "bonjeon";

export interface VillageLogItem {
  category: string;
  brandId: string;
  brandName: string;
  savedRank: number;
  savedEdition: string;
  source: VillageLogSource;
  savedAt: string;
}

interface LegacyDexItem {
  id?: string;
  name?: string;
  category?: string;
  rank?: number;
  weekStart?: string;
}

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function canonicalCategory(value: string, aliases?: Record<string, string>) {
  const trimmed = value.trim();
  if (!trimmed) return "places-cafes";
  if (isCategoryKey(trimmed)) return trimmed;
  const featured = MACHINE_CATEGORIES.find((item) => item.name === trimmed || item.tab === trimmed || item.key === trimmed);
  if (featured) return featured.key;
  return aliases?.[trimmed] || trimmed;
}

function logKey(item: Pick<VillageLogItem, "category" | "brandId">) {
  return `${item.category}:${item.brandId}`;
}

function isLogItem(value: unknown): value is VillageLogItem {
  if (!value || typeof value !== "object") return false;
  const item = value as VillageLogItem;
  return Boolean(item.category && item.brandId && item.brandName && Number.isFinite(item.savedRank) && item.savedEdition && item.source && item.savedAt);
}

function normalizeItems(items: VillageLogItem[], aliases?: Record<string, string>) {
  const merged: VillageLogItem[] = [];
  const seen = new Map<string, number>();
  for (const item of items) {
    const next = { ...item, category: canonicalCategory(item.category, aliases) };
    const key = logKey(next);
    const index = seen.get(key);
    if (index == null) {
      seen.set(key, merged.length);
      merged.push(next);
      continue;
    }
    if (merged[index].savedAt < next.savedAt) merged[index] = next;
  }
  return merged;
}

function readRaw(): VillageLogItem[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(VILLAGE_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isLogItem) : [];
  } catch {
    return [];
  }
}

function writeRaw(items: VillageLogItem[]) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(VILLAGE_LOG_KEY, JSON.stringify(items));
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "QuotaExceededError")) {
      try {
        window.localStorage.setItem(VILLAGE_LOG_KEY, JSON.stringify(items.slice(0, 40)));
      } catch {
        /* quota or private mode */
      }
    }
  }
}

function migrateLegacy(existing: VillageLogItem[]): VillageLogItem[] {
  if (!canUseStorage()) return existing;
  try {
    const raw = window.localStorage.getItem(LEGACY_DEX_KEY);
    if (!raw) return existing;
    const parsed = JSON.parse(raw) as LegacyDexItem[];
    if (!Array.isArray(parsed)) return existing;
    const merged = [...existing];
    for (const item of parsed) {
      if (!item.id || !item.name || !item.weekStart || !Number.isFinite(item.rank)) continue;
      merged.push({
        category: canonicalCategory(item.category || "places-cafes"),
        brandId: item.id,
        brandName: item.name,
        savedRank: Number(item.rank),
        savedEdition: item.weekStart,
        source: "claw",
        savedAt: `${item.weekStart}T00:00:00.000Z`,
      });
    }
    return merged;
  } catch {
    return existing;
  }
}

export function rewriteVillageLogCategories(aliases: Record<string, string>): VillageLogItem[] {
  const next = normalizeItems(migrateLegacy(readRaw()), aliases).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  writeRaw(next);
  return next;
}

export function readVillageLog(): VillageLogItem[] {
  const next = normalizeItems(migrateLegacy(readRaw())).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  writeRaw(next);
  return next;
}

export function saveVillageLog(entry: VillageLogItem): VillageLogItem[] {
  const current = readVillageLog();
  const nextEntry = { ...entry, category: canonicalCategory(entry.category) };
  const key = logKey(nextEntry);
  const next = [nextEntry, ...current.filter((item) => logKey(item) !== key)];
  writeRaw(next);
  return next;
}

export function rankDeltaLabel(from: number | null | undefined, to: number | null | undefined): string {
  if (from == null || to == null || !Number.isFinite(from) || !Number.isFinite(to)) return "기록 없음";
  const delta = from - to;
  if (delta > 0) return `▲${delta}`;
  if (delta < 0) return `▼${Math.abs(delta)}`;
  return "유지";
}
