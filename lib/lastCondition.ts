export const LAST_CONDITION_KEY = "bonjeon.lastCondition";

export interface LastCondition {
  budget: number;
  cat: string;
  leftId: string;
  rightId: string;
  hallMargin: number;
  deliveryMode: boolean;
  deliveryShare: number;
  platformRate: number;
  extraStartupInput: string;
  rentInput: string;
  laborInput: string;
  costRate: number;
  weekStart: string;
  savedAt: number;
}

export function readLastCondition(): LastCondition | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_CONDITION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastCondition;
    if (!parsed || !parsed.cat || !parsed.leftId || !parsed.rightId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeLastCondition(item: LastCondition): void {
  window.localStorage.setItem(LAST_CONDITION_KEY, JSON.stringify(item));
}
