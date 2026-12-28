import ftcFile from "@/data/ftc-franchises.json";

export interface FtcBrand {
  genrankId: string;
  genrankSlug: string | null;
  genrankName: string;
  genrankRank: number;
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  ftcBrandName: string;
  corpName: string;
  industryLarge: string;
  industryMid: string;
  year: number;
  stores: {
    franchiseCount: number;
    newStores: number;
    contractEnded: number;
    contractCancelled: number;
    nameChanged: number;
    avgSalesThousand: number;
    areaAvgSalesThousand: number;
  };
  startup: {
    franchiseFeeThousand: number;
    educationFeeThousand: number;
    depositThousand: number;
    otherFeeThousand: number;
    totalThousand: number;
  };
}

export interface FtcFile {
  meta: {
    year: number;
    collectedAt: string;
    unit: string;
    genrankWeekStart: string;
    sources: {
      franchiseStores: string;
      startupCosts: string;
      ftcViewer: string;
      genrank: string;
    };
    counts: {
      ftcStoreRows: number;
      ftcStartupRows: number;
      matched: number;
      unmatched: number;
      ambiguous: number;
    };
  };
  brands: FtcBrand[];
}

export const FTC_DATA = ftcFile as FtcFile;

const CATEGORY_LABELS: Record<string, string> = {
  "places-cafes": "카페·베이커리",
  "services-restaurant-brands": "외식 프랜차이즈",
  "places-dining": "식당",
  "places-dining-korean": "한식",
  "places-dining-western": "양식",
  "places-dining-chinese": "중식",
  "places-dining-japanese": "일식",
  "places-study-cafes": "스터디카페",
};

export const FTC_CATEGORIES = [...new Set(FTC_DATA.brands.map((brand) => brand.categoryKey))].map((key) => ({
  key,
  label: CATEGORY_LABELS[key] || FTC_DATA.brands.find((brand) => brand.categoryKey === key)?.categoryName || key,
}));

export function brandsForCategory(categoryKey: string): FtcBrand[] {
  return FTC_DATA.brands.filter((brand) => brand.categoryKey === categoryKey).sort((a, b) => a.genrankRank - b.genrankRank);
}

export function findBrands(idOrSlug: string): FtcBrand[] {
  return FTC_DATA.brands.filter((brand) => brand.genrankId === idOrSlug || brand.genrankSlug === idOrSlug);
}

export function findBrand(idOrSlug: string): FtcBrand | null {
  return findBrands(idOrSlug)[0] || null;
}

export function findBrandInCategory(categoryKey: string, idOrSlug: string | undefined): FtcBrand | null {
  const list = brandsForCategory(categoryKey);
  if (!idOrSlug) return list[0] || null;
  return list.find((brand) => brand.genrankId === idOrSlug || brand.genrankSlug === idOrSlug) || list[0] || null;
}

export function thousandToWon(value: number): number {
  return value * 1000;
}

export function closedCount(brand: FtcBrand): number {
  return brand.stores.contractEnded + brand.stores.contractCancelled;
}

export function closeRate(brand: FtcBrand): number | null {
  if (brand.stores.franchiseCount <= 0) return null;
  return (closedCount(brand) / brand.stores.franchiseCount) * 100;
}

export const SMALL_SAMPLE_MIN_STORES = 100;

export function isSmallSample(brand: FtcBrand): boolean {
  return brand.stores.franchiseCount > 0 && brand.stores.franchiseCount < SMALL_SAMPLE_MIN_STORES;
}
