export interface MachineCategory {
  key: string;
  tab: string;
  name: string;
}

export type CategoryGroup = "먹거리·장소" | "앱·제품" | "콘텐츠·취미" | "동물·자연" | "기타";

export interface CatalogCategory {
  key: string;
  name: string;
  group: CategoryGroup;
}

export const MACHINE_CATEGORIES: MachineCategory[] = [
  { key: "places-cafes", tab: "카페", name: "카페 및 베이커리" },
  { key: "services-restaurant-brands", tab: "외식", name: "외식 프랜차이즈" },
  { key: "places-dining", tab: "식당", name: "식당" },
  { key: "software-ecommerce-shopping", tab: "쇼핑 앱", name: "쇼핑 앱 및 오픈마켓" },
  { key: "software-ecommerce-secondhand", tab: "중고거래", name: "중고거래 앱" },
  { key: "animals-cats", tab: "고양이", name: "고양이" },
  { key: "animals-dogs", tab: "강아지", name: "강아지" },
  { key: "content-tv-kdramas", tab: "K-드라마", name: "K-드라마" },
  { key: "content-tv-anime", tab: "애니메이션", name: "애니메이션 시리즈" },
  { key: "places-travel-countries", tab: "여행 국가", name: "국가" },
  { key: "activities-social", tab: "사교 활동", name: "사교 활동" },
  { key: "software-os-browsers", tab: "웹 브라우저", name: "웹 브라우저" },
];

export const CATEGORY_GROUPS: CategoryGroup[] = ["먹거리·장소", "앱·제품", "콘텐츠·취미", "동물·자연", "기타"];

export const DEFAULT_CATEGORY = MACHINE_CATEGORIES[0].key;

export const POPULAR_CATEGORY_KEYS = [
  "places-cafes",
  "services-restaurant-brands",
  "places-dining",
  "animals-cats",
  "animals-dogs",
] as const;

const REGULATED =
  /^(services-health|services-legal|services-financial|software-finance|software-health-telemedicine|software-industry-medical|products-health-otc|services-pets-vets|services-care-senior|concepts-finance)(-|$)/;

export function findMachineCategory(key: string): MachineCategory | null {
  return MACHINE_CATEGORIES.find((item) => item.key === key) || null;
}

export function isCategoryKey(key: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key);
}

export function isRegulatedCategory(input: { key: string; name_ko?: string | null; name_en?: string | null; parent_key?: string | null }): boolean {
  const blob = `${input.key} ${input.parent_key || ""} ${input.name_ko || ""} ${input.name_en || ""}`;
  if (REGULATED.test(input.key) || (input.parent_key && REGULATED.test(input.parent_key))) return true;
  return /병원|의원|치과|의료|법률|변호|금융|은행|보험|증권|대출|hospital|clinic|dental|legal|lawyer|finance|bank|insurance/i.test(blob);
}

export function categoryGroup(key: string, parentKey?: string | null): CategoryGroup {
  if (key.startsWith("animals-") || key.startsWith("products-pets") || (parentKey || "").startsWith("animals")) return "동물·자연";
  if (
    key.startsWith("places-") ||
    key.startsWith("products-food") ||
    key.startsWith("services-restaurant") ||
    key.startsWith("services-travel") ||
    (parentKey || "").startsWith("places")
  ) {
    return "먹거리·장소";
  }
  if (key.startsWith("software-") || key.startsWith("products-") || key.startsWith("digital-")) return "앱·제품";
  if (key.startsWith("content-") || key.startsWith("activities-") || key.startsWith("events-")) return "콘텐츠·취미";
  return "기타";
}
