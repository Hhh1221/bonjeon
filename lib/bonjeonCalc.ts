export type ExitLabel = "주의: 폐점·명의변경 많음" | "보통" | "안정";

export interface BonjeonCitation {
  domain: string;
  title: string;
  url: string | null;
}

export interface BonjeonBrand {
  id: string;
  name: string;
  categoryKey: string;
  rank: number;
  /** 이번 주 API 순위면 true, 저장된 순위면 false */
  rankLive: boolean;
  genrankUrl: string;
  previousRank: number | null;
  historyRank: number | null;
  historyWeek: string | null;
  ftcBrandName: string;
  franchiseCount: number;
  closed: number;
  nameChanged: number;
  exitCount: number;
  exitRate: number;
  exitLabel: ExitLabel;
  avgSalesThousand: number;
  startupThousand: number;
  year: number;
}

export interface BonjeonCategoryPack {
  key: string;
  tab: string;
  name: string;
  brands: BonjeonBrand[];
  citations: BonjeonCitation[];
  live: boolean;
  staleAt?: string;
}

export interface BonjeonPayload {
  weekStart: string;
  year: number;
  categories: BonjeonCategoryPack[];
  staleAt?: string;
}

export function paybackMonths(startupThousand: number, avgSalesThousand: number, margin: number): number | null {
  const monthly = (avgSalesThousand * 1000) / 12;
  const kept = monthly * margin;
  if (kept <= 0) return null;
  return (startupThousand * 1000) / kept;
}
