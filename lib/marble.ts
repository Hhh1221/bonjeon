import { formatEditionKo } from "./dates";
import { loadBonjeonBrands } from "./bonjeon";
import { paybackMonths, type BonjeonBrand } from "./bonjeonCalc";
import { DEFAULT_LEAF, loadLocalBias } from "./localBias";
import { brandKey } from "./machine";
import { fetchMolitAptPrice } from "./publicApis";
import { GEO_REGIONS, geoById, type RegionGeo } from "./regionGeo";
import { latestCompletedWeekStart } from "./genrank";
import { genrankCategoryUrl, genrankQuestionUrl } from "./urls";
import { MARBLE_TILES, type MarbleBoard, type MarbleTownCard } from "./marbleShared";

export { MARBLE_PASS_START, MARBLE_START_CASH, MARBLE_TILES } from "./marbleShared";
export type { MarbleBoard, MarbleTile, MarbleTownCard } from "./marbleShared";

const TOWN_SPECS: Array<{ regionId: string; label: string }> = [
  { regionId: "seoul-gangnam", label: "강남" },
  { regionId: "seoul-seongdong", label: "성수" },
  { regionId: "seoul-mapo", label: "홍대" },
  { regionId: "busan-haeundae", label: "해운대" },
  { regionId: "busan-seomyeon", label: "서면" },
  { regionId: "daejeon-dunsan", label: "둔산" },
  { regionId: "daegu", label: "동성로" },
  { regionId: "jeju", label: "제주" },
  { regionId: "seoul-jongno", label: "종로" },
  { regionId: "gg-bundang", label: "분당" },
  { regionId: "jeonju", label: "전주" },
  { regionId: "gangneung", label: "강릉" },
];

function wonFromThousand(thousand: number): number {
  return Math.round(thousand * 1000);
}

function matchBrand(shopName: string, brands: BonjeonBrand[]): BonjeonBrand | null {
  const key = brandKey(shopName);
  return (
    brands.find((brand) => brandKey(brand.name) === key || brandKey(brand.ftcBrandName) === key) ||
    brands.find((brand) => key && (brandKey(brand.name).includes(key) || key.includes(brandKey(brand.name)))) ||
    brands[0] ||
    null
  );
}

function factLine(place: string, avgEok: number | null, shopName: string, startupWon: number | null): string {
  if (avgEok == null || !startupWon) {
    return `${place} 아파트 실거래가와 ${shopName || "AI 1위 카페"} 창업비를 아직 한 줄로 맞추지 못했습니다.`;
  }
  const aptWon = avgEok * 100_000_000;
  const count = Math.max(1, Math.round(aptWon / startupWon));
  return `${place} 아파트 1채 실거래가(${avgEok}억) = AI 1위 카페 약 ${count}개 창업비`;
}

export function marblePlace(region: RegionGeo, label?: string): string {
  return label || region.aliases[0] || region.nameKo;
}

export async function loadMarbleTown(regionId: string, brands?: BonjeonBrand[], weekStart?: string): Promise<MarbleTownCard | null> {
  const region = geoById(regionId);
  const spec = TOWN_SPECS.find((item) => item.regionId === regionId);
  if (!region) return null;
  const weekLoaded = weekStart ? { ok: true as const, data: weekStart } : await latestCompletedWeekStart(true);
  const week = weekLoaded.ok ? weekLoaded.data : "";
  const cafeBrands = brands || (week ? await loadBonjeonBrands(["places-cafes"], week) : []);
  const [bias, apt] = await Promise.all([
    loadLocalBias(regionId, DEFAULT_LEAF, true),
    fetchMolitAptPrice(region.lawdCd),
  ]);
  const shop = bias.ok ? bias.data.shops[0] : null;
  const brand = matchBrand(shop?.name || "", cafeBrands);
  const startupWon = brand ? wonFromThousand(brand.startupThousand) : null;
  const exitRate = brand ? brand.exitRate : null;
  const months = brand ? paybackMonths(brand.startupThousand, brand.avgSalesThousand, 0.15) : null;
  const share = shop ? Math.round((shop.mentions * 100) / Math.max(shop.answers, 1)) : 0;
  const buyPrice = startupWon && startupWon > 0 ? startupWon : 80_000_000;
  const toll = Math.max(2_000_000, Math.round((buyPrice * Math.max(share, 8)) / 400));
  const place = marblePlace(region, spec?.label);
  const edition = week ? `${formatEditionKo(week)} 에디션` : "2026년 12월 27일 에디션";
  return {
    regionId,
    place,
    shopName: shop?.name || "",
    shopShare: share,
    reviewPercent: bias.ok ? bias.data.blogReviewPercent : 0,
    avgEok: apt.avgEok,
    tradeCount: apt.tradeCount,
    brandName: brand?.name || "",
    startupWon,
    exitRate,
    paybackMonths: months == null ? null : Math.round(months),
    buyPrice,
    toll,
    crisis: Boolean(exitRate != null && exitRate >= 0.173),
    fact: factLine(place, apt.avgEok, shop?.name || brand?.name || "카페", startupWon),
    questionUrl: bias.ok ? bias.data.questionUrl : genrankQuestionUrl(`${DEFAULT_LEAF}--${regionId}`),
    categoryUrl: genrankCategoryUrl(DEFAULT_LEAF),
    shopUrl: shop?.genrankUrl || brand?.genrankUrl || genrankCategoryUrl(DEFAULT_LEAF),
    editionLabel: edition,
    weekStart: week,
    empty: !shop,
  };
}

export async function loadMarbleBoard(): Promise<MarbleBoard> {
  const weekLoaded = await latestCompletedWeekStart(true);
  const weekStart = weekLoaded.ok ? weekLoaded.data : "";
  const brands = weekStart ? await loadBonjeonBrands(["places-cafes"], weekStart) : [];
  const towns: Record<string, MarbleTownCard> = {};
  const ids = TOWN_SPECS.map((item) => item.regionId);
  for (let i = 0; i < ids.length; i += 4) {
    const chunk = ids.slice(i, i + 4);
    const cards = await Promise.all(chunk.map((id) => loadMarbleTown(id, brands, weekStart)));
    for (const card of cards) {
      if (card) towns[card.regionId] = card;
    }
  }
  const startTown = towns["seoul-gangnam"] || Object.values(towns)[0] || null;
  return {
    tiles: MARBLE_TILES,
    towns,
    startTown,
    editionLabel: weekStart ? `${formatEditionKo(weekStart)} 에디션` : "2026년 12월 27일 에디션",
    weekStart,
    categoryUrl: genrankCategoryUrl(DEFAULT_LEAF),
  };
}

export function marbleTownIds(): string[] {
  return TOWN_SPECS.map((item) => item.regionId);
}

export function knownMarbleRegion(regionId: string): boolean {
  return Boolean(geoById(regionId) && GEO_REGIONS.some((row) => row.regionId === regionId) && marbleTownIds().includes(regionId));
}
