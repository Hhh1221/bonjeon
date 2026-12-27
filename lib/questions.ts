export interface KnownQuestion {
  slug: string;
  categoryKey: string;
  text: string | null;
}

export const KNOWN_QUESTIONS: KnownQuestion[] = [
  { slug: "cafes-best-general", categoryKey: "places-cafes", text: "카페 프랜차이즈 순위 알려줘" },
  { slug: "cafes-transactional-general", categoryKey: "places-cafes", text: "저가 커피 브랜드 중에 맛있는 곳 어디야?" },
  { slug: "cafes-best-general-2", categoryKey: "places-cafes", text: "프리미엄 카페 프랜차이즈 중에 커피 맛있는 곳 어디야?" },
  { slug: "cafes-best-general-3", categoryKey: "places-cafes", text: "디저트 맛있는 카페 브랜드 추천해 줘" },
  { slug: "cafes-best-general-4", categoryKey: "places-cafes", text: null },
  { slug: "cafes-best-general-5", categoryKey: "places-cafes", text: null },
  { slug: "cafes-best-general-6", categoryKey: "places-cafes", text: null },
  { slug: "cafes-best-general-7", categoryKey: "places-cafes", text: null },
  { slug: "restaurant-brands-best-general", categoryKey: "services-restaurant-brands", text: null },
  { slug: "restaurant-brands-best-general-2", categoryKey: "services-restaurant-brands", text: null },
  { slug: "restaurant-brands-best-general-3", categoryKey: "services-restaurant-brands", text: null },
  { slug: "restaurant-brands-best-general-4", categoryKey: "services-restaurant-brands", text: null },
  { slug: "restaurant-brands-best-general-5", categoryKey: "services-restaurant-brands", text: null },
  { slug: "restaurant-brands-best-general-6", categoryKey: "services-restaurant-brands", text: null },
  { slug: "restaurant-brands-best-general-7", categoryKey: "services-restaurant-brands", text: "창업하기 좋은 외식 프랜차이즈 추천해 줘" },
  { slug: "restaurant-brands-best-general-8", categoryKey: "services-restaurant-brands", text: null },
];

export function findQuestion(slug: string): KnownQuestion | null {
  return KNOWN_QUESTIONS.find((item) => item.slug === slug) || null;
}
