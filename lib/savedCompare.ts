export const SAVED_COMPARE_KEY = "bonjeon.savedCompares";

export interface SavedCompare {
  id: string;
  href: string;
  left: string;
  right: string;
  categoryLabel: string;
  budgetManwon: number;
  savedAt: number;
}

export function readSavedCompares(): SavedCompare[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_COMPARE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedCompare[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id && item.href) : [];
  } catch {
    return [];
  }
}

export function writeSavedCompares(items: SavedCompare[]): void {
  window.localStorage.setItem(SAVED_COMPARE_KEY, JSON.stringify(items.slice(0, 20)));
}

export function toggleSavedCompare(item: SavedCompare): boolean {
  const items = readSavedCompares();
  const exists = items.some((row) => row.id === item.id);
  writeSavedCompares(exists ? items.filter((row) => row.id !== item.id) : [item, ...items]);
  return !exists;
}
