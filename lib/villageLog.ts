import { isCategoryKey, MACHINE_CATEGORIES } from "@/lib/categories";

export const VILLAGE_LOG_KEY = "rankvillage:log:v1";
export const VILLAGE_LOG_EVENT = "rankvillage:log";
const LEGACY_DEX_KEY = "ai-claw.dex";
const MAX_LOG_ITEMS = 200;
const MAX_RAW_CHARS = 400_000;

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

let notifying = false;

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
  const texts = [item.category, item.brandId, item.brandName, item.savedEdition, item.source, item.savedAt];
  return texts.every((text) => typeof text === "string" && text !== "") && Number.isFinite(item.savedRank);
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
    } else if (merged[index].savedAt < next.savedAt) {
      merged[index] = next;
    }
    if (merged.length >= MAX_LOG_ITEMS * 2) break;
  }
  return merged.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1)).slice(0, MAX_LOG_ITEMS);
}

function readStoredRaw(): string | null {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(VILLAGE_LOG_KEY);
  } catch {
    return null;
  }
}

function readRaw(): VillageLogItem[] {
  const raw = readStoredRaw();
  if (!raw || raw.length > MAX_RAW_CHARS) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isLogItem).slice(0, MAX_LOG_ITEMS * 2) : [];
  } catch {
    return [];
  }
}

function notifyLog() {
  if (!canUseStorage() || notifying) return;
  notifying = true;
  try {
    window.dispatchEvent(new Event(VILLAGE_LOG_EVENT));
  } finally {
    notifying = false;
  }
}

function writeRaw(items: VillageLogItem[], notify = true) {
  if (!canUseStorage()) return false;
  const next = items.slice(0, MAX_LOG_ITEMS);
  const serialized = JSON.stringify(next);
  try {
    if (window.localStorage.getItem(VILLAGE_LOG_KEY) === serialized) return false;
    window.localStorage.setItem(VILLAGE_LOG_KEY, serialized);
    if (notify) notifyLog();
    return true;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "QuotaExceededError")) return false;
    try {
      const trimmed = JSON.stringify(next.slice(0, 40));
      if (window.localStorage.getItem(VILLAGE_LOG_KEY) === trimmed) return false;
      window.localStorage.setItem(VILLAGE_LOG_KEY, trimmed);
      if (notify) notifyLog();
      return true;
    } catch {
      return false;
    }
  }
}

function migrateLegacy(existing: VillageLogItem[]): { items: VillageLogItem[]; migrated: boolean } {
  if (!canUseStorage()) return { items: existing, migrated: false };
  try {
    const raw = window.localStorage.getItem(LEGACY_DEX_KEY);
    if (!raw || raw.length > MAX_RAW_CHARS) return { items: existing, migrated: false };
    const parsed = JSON.parse(raw) as LegacyDexItem[];
    if (!Array.isArray(parsed)) return { items: existing, migrated: false };
    const merged = [...existing];
    for (const item of parsed.slice(0, MAX_LOG_ITEMS)) {
      if (!item || typeof item.id !== "string" || typeof item.name !== "string" || typeof item.weekStart !== "string") continue;
      if (!item.id || !item.name || !item.weekStart || !Number.isFinite(item.rank)) continue;
      merged.push({
        category: canonicalCategory(typeof item.category === "string" ? item.category : "places-cafes"),
        brandId: item.id,
        brandName: item.name,
        savedRank: Number(item.rank),
        savedEdition: item.weekStart,
        source: "claw",
        savedAt: `${item.weekStart}T00:00:00.000Z`,
      });
    }
    return { items: merged, migrated: true };
  } catch {
    return { items: existing, migrated: false };
  }
}

function dropLegacy() {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(LEGACY_DEX_KEY);
  } catch {
    /* private mode */
  }
}

function materialize(aliases?: Record<string, string>) {
  const migrated = migrateLegacy(readRaw());
  const next = normalizeItems(migrated.items, aliases);
  const stored = readStoredRaw();
  if (migrated.migrated || (stored !== null && stored !== JSON.stringify(next)) || (stored === null && next.length > 0)) {
    writeRaw(next, false);
    if (migrated.migrated) dropLegacy();
  }
  return next;
}

export function rewriteVillageLogCategories(aliases: Record<string, string>): VillageLogItem[] {
  const before = readStoredRaw();
  const next = materialize(aliases);
  if (readStoredRaw() !== before) notifyLog();
  return next;
}

export function readVillageLog(): VillageLogItem[] {
  try {
    return materialize();
  } catch {
    return [];
  }
}

export function saveVillageLog(entry: VillageLogItem): VillageLogItem[] {
  const current = readVillageLog();
  const nextEntry = { ...entry, category: canonicalCategory(entry.category) };
  const key = logKey(nextEntry);
  const next = [nextEntry, ...current.filter((item) => logKey(item) !== key)].slice(0, MAX_LOG_ITEMS);
  writeRaw(next, true);
  return next;
}

export function clearVillageLog() {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(VILLAGE_LOG_KEY);
    window.localStorage.removeItem(LEGACY_DEX_KEY);
  } catch {
    /* private mode */
  }
  notifyLog();
}

export function rankDeltaLabel(from: number | null | undefined, to: number | null | undefined): string {
  if (from == null || to == null || !Number.isFinite(from) || !Number.isFinite(to)) return "기록 없음";
  const delta = from - to;
  if (delta > 0) return `▲${delta}`;
  if (delta < 0) return `▼${Math.abs(delta)}`;
  return "유지";
}
