import { DOLL_FILLS, type MachineDoll } from "./machine";
import { DEFAULT_LEAF, loadLocalBias } from "./localBias";
import { fetchKmaWeather, fetchTourSpotPhoto } from "./publicApis";
import { geoById, type RegionGeo } from "./regionGeo";
import { genrankCategoryUrl, genrankQuestionUrl } from "./urls";

export const CLAW_LOCAL_DEFAULT = "busan-seomyeon";

export interface ClawLocalShop {
  id: string;
  name: string;
  share: number;
  genrankUrl: string;
}

export interface ClawLocalPack {
  regionId: string;
  regionName: string;
  weatherBadge: string;
  tempC: number | null;
  weatherLabel: string;
  shops: ClawLocalShop[];
  dolls: MachineDoll[];
  photoUrl: string | null;
  photoLabel: string;
  photoTitle: string;
  questionUrl: string;
  categoryUrl: string;
  editionLabel: string;
  weekStart: string;
  mapQuery: string;
  empty: boolean;
  message: string;
}

function weatherWord(pty: string, label: string): string {
  if (pty === "0" || label === "강수 없음") return "맑음";
  return label;
}

export function clawWeatherBadge(regionName: string, tempC: number | null, weatherLabel: string): string {
  const temp = tempC == null ? "기온 기록 없음" : `${tempC}°C`;
  return `지금 ${regionName} ${temp} ${weatherLabel} · 오늘 갈 곳 뽑기`;
}

function shopsToDolls(shops: ClawLocalShop[]): MachineDoll[] {
  return shops.slice(0, 12).map((shop, index) => {
    const rank = index + 1;
    const heavy = rank <= 3;
    const rare = rank >= 8;
    return {
      id: shop.id,
      slug: null,
      name: shop.name,
      rank,
      score: shop.share,
      kind: "capsule" as const,
      fill: DOLL_FILLS[index % DOLL_FILLS.length],
      stamp: heavy ? "대표 인기" : rare ? "희귀템" : "의외의 발견",
      rarity: rare ? "희귀" : "인기",
      mass: heavy ? 1.55 - rank * 0.06 : rare ? 0.52 : 0.92,
      size: Math.round((heavy ? 35 - rank : rare ? 31 : 33) * 0.9 * 0.78),
      slipChance: heavy ? 0.88 : rare ? 0.1 : 0.18,
      partners: [],
      genrankUrl: shop.genrankUrl,
      aiTotal: null,
      aiMentioned: [],
      blindSpot: false,
      sources: [],
      blindLine: `${shop.name}은 이 동네 답변의 ${shop.share}%에서 이름이 나왔습니다.`,
    };
  });
}

export async function loadClawLocal(regionId: string): Promise<ClawLocalPack> {
  const region: RegionGeo | undefined = geoById(regionId) || geoById(CLAW_LOCAL_DEFAULT);
  const safeId = region?.regionId || CLAW_LOCAL_DEFAULT;
  const place = region || geoById(CLAW_LOCAL_DEFAULT)!;
  const [bias, weather, photo] = await Promise.all([
    loadLocalBias(safeId, DEFAULT_LEAF, true),
    fetchKmaWeather(place.nx, place.ny),
    fetchTourSpotPhoto(place.areaCode, place.sigunguCode, place),
  ]);
  const weatherLabel = weatherWord(weather.pty, weather.label);
  const shops: ClawLocalShop[] = bias.ok
    ? bias.data.shops.map((shop) => ({
        id: shop.id,
        name: shop.name,
        share: Math.round((shop.mentions * 100) / Math.max(shop.answers, 1)),
        genrankUrl: shop.genrankUrl,
      }))
    : [];
  const regionName = place.aliases.includes("서면") && safeId === "busan-seomyeon" ? "부산진구" : place.nameKo;
  return {
    regionId: safeId,
    regionName,
    weatherBadge: clawWeatherBadge(regionName, weather.tempC, weatherLabel),
    tempC: weather.tempC,
    weatherLabel,
    shops,
    dolls: shopsToDolls(shops),
    photoUrl: photo.imageUrl,
    photoLabel: photo.typeLabel,
    photoTitle: photo.maskedTitle,
    questionUrl: bias.ok ? bias.data.questionUrl : genrankQuestionUrl(`${DEFAULT_LEAF}--${safeId}`),
    categoryUrl: genrankCategoryUrl(DEFAULT_LEAF),
    editionLabel: bias.ok ? bias.data.editionLabel : "2026년 12월 27일 에디션",
    weekStart: bias.ok ? bias.data.weekStart : "",
    mapQuery: `${place.sido} ${place.nameKo} 카페`,
    empty: shops.length === 0,
    message: bias.ok ? "" : bias.message,
  };
}
