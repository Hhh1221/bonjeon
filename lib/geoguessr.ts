import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { formatEditionKo } from "./dates";
import { getQuestionResults, latestCompletedWeekStart } from "./genrank";
import { DEFAULT_LEAF } from "./localBias";
import { within } from "./machine";
import { fetchKmaWeather, fetchMolitAptPrice, fetchTourSpotPhoto } from "./publicApis";
import { GEO_REGIONS, geoById, maskRegionText, type RegionGeo } from "./regionGeo";
import { genrankBrandUrl, genrankCategoryUrl, genrankQuestionUrl } from "./urls";

const WAIT_MS = 7000;
const TOKEN_TTL_MS = 6 * 60 * 60 * 1000;

export interface GeoShopClue {
  name: string;
  share: number;
  genrankUrl: string;
}

export interface GeoRoundClues {
  round: number;
  token: string;
  shops: GeoShopClue[];
  reviewPercent: number;
  weather: { tempC: number | null; humidity: number | null; label: string };
  apt: { avgEok: number | null; tradeCount: number };
  photo: { imageUrl: string | null; typeLabel: string };
  trait: string;
  candidates: Array<{ regionId: string; shortName: string; lat: number; lng: number }>;
  editionLabel: string;
  weekStart: string;
  genrankHref: string;
  questionUrl: string;
  note: string;
}

export interface GeoGuessResult {
  answerId: string;
  answerName: string;
  answerSido: string;
  lat: number;
  lng: number;
  km: number;
  score: number;
  fact: string;
  questionUrl: string;
  categoryUrl: string;
  shops: GeoShopClue[];
  editionLabel: string;
}

function secret(): string {
  return process.env.GENRANK_API_KEY || process.env.FTC_DATA_API_KEY || "rankvillage-geo";
}

function tokenKey(): Buffer {
  return createHash("sha256").update(secret()).digest();
}

export function issueToken(regionId: string, round: number): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenKey(), iv);
  const payload = JSON.stringify({ regionId, round, exp: Date.now() + TOKEN_TTL_MS });
  const enc = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url");
}

export function readToken(token: string): { regionId: string; round: number } | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", tokenKey(), iv);
    decipher.setAuthTag(tag);
    const parsed = JSON.parse(Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8")) as {
      regionId?: string;
      round?: number;
      exp?: number;
    };
    const regionId = String(parsed.regionId || "");
    const round = Number(parsed.round);
    if (!geoById(regionId) || !Number.isInteger(round) || round < 1 || round > 5) return null;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { regionId, round };
  } catch {
    return null;
  }
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickRegion(seed: string, used: string[]): RegionGeo {
  const pool = GEO_REGIONS.filter((row) => !used.includes(row.regionId));
  const list = pool.length ? pool : GEO_REGIONS;
  return list[hashSeed(seed) % list.length];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function pickCandidates(answer: RegionGeo, seed: string) {
  const others = GEO_REGIONS.filter((row) => row.regionId !== answer.regionId).sort(
    (a, b) => hashSeed(`${seed}-${a.regionId}`) - hashSeed(`${seed}-${b.regionId}`),
  );
  const decoys: RegionGeo[] = [];
  const take = (row: RegionGeo | undefined) => {
    if (!row || decoys.length >= 3) return;
    if (decoys.some((item) => item.regionId === row.regionId)) return;
    decoys.push(row);
  };
  take(others.find((row) => row.zone !== answer.zone && row.priceBand !== answer.priceBand && haversineKm(row.lat, row.lng, answer.lat, answer.lng) >= 80));
  take(others.find((row) => row.zone !== answer.zone && !decoys.some((item) => item.zone === row.zone) && row.priceBand !== answer.priceBand));
  take(others.find((row) => row.zone !== answer.zone && row.priceBand === answer.priceBand));
  take(others.find((row) => row.priceBand !== answer.priceBand && !decoys.some((item) => item.priceBand === row.priceBand)));
  for (const row of others) take(row);
  return [answer, ...decoys]
    .sort((a, b) => hashSeed(`${seed}-pin-${a.regionId}`) - hashSeed(`${seed}-pin-${b.regionId}`))
    .map((row) => ({ regionId: row.regionId, shortName: row.shortName, lat: row.lat, lng: row.lng }));
}

export function roundScoreOf(guessId: string, answerId: string, km: number): number {
  if (guessId === answerId) return 20;
  return Math.max(0, Math.min(10, Math.round(10 * Math.exp(-km / 220))));
}

function citationKind(domain: string, type?: string | null) {
  if (/^(m\.)?blog\.|\.tistory\.com$|\.blogspot\.com$|^brunch\.co\.kr$/.test(domain) || type === "blog") return true;
  return type === "community" || type === "social" || type === "media";
}

async function loadShopClues(region: RegionGeo): Promise<{ shops: GeoShopClue[]; reviewPercent: number; weekStart: string; questionSlug: string; note: string }> {
  const weekLoaded = await within(latestCompletedWeekStart(true), WAIT_MS);
  const weekStart = weekLoaded?.ok ? weekLoaded.data : "";
  const slug = `${DEFAULT_LEAF}--${region.regionId}`;
  const results = await within(getQuestionResults(slug, weekStart || undefined), WAIT_MS);
  if (!results?.ok) {
    return { shops: [], reviewPercent: 0, weekStart, questionSlug: slug, note: "이 동네 가게 기록을 아직 받지 못했습니다." };
  }
  const ok = (results.data.responses || []).filter((item) => item.status === "ok");
  const shops = new Map<string, { name: string; mentions: number; genrankUrl: string }>();
  let citeTotal = 0;
  let reviewCites = 0;
  for (const response of ok) {
    const seen = new Set<string>();
    for (const entity of response.entities || []) {
      if (!entity.name) continue;
      const key = entity.id || entity.name;
      if (seen.has(key)) continue;
      seen.add(key);
      const current = shops.get(key) || { name: entity.name, mentions: 0, genrankUrl: genrankBrandUrl(entity.slug || entity.id) };
      current.mentions += 1;
      shops.set(key, current);
    }
    for (const citation of response.citations || []) {
      if (!citation.domain && !citation.url) continue;
      citeTotal += 1;
      if (citationKind(citation.domain || "", citation.type)) reviewCites += 1;
    }
  }
  const ranked = [...shops.values()].sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name, "ko")).slice(0, 3);
  const answers = Math.max(ok.length, 1);
  return {
    shops: ranked.map((shop) => ({
      name: maskRegionText(shop.name, region),
      share: Math.round((shop.mentions * 100) / answers),
      genrankUrl: shop.genrankUrl,
    })),
    reviewPercent: citeTotal ? Math.round((reviewCites * 100) / citeTotal) : 0,
    weekStart: results.data.week_start || weekStart,
    questionSlug: results.data.question?.slug || slug,
    note: ranked.length ? "" : "이 동네에서 AI가 부른 가게 이름이 비어 있습니다.",
  };
}

export function scoreFromKm(km: number): number {
  return Math.max(0, Math.round(1000 * Math.exp(-km / 180)));
}

function factLine(region: RegionGeo, shops: GeoShopClue[], reviewPercent: number, avgEok: number | null, tempC: number | null): string {
  const names = shops.slice(0, 2).map((shop) => shop.name);
  const shopPart = names.length >= 2 ? `${names[0]}·${names[1]}` : names[0] || "확인된 가게";
  const price = avgEok == null ? "기록 없음" : `${avgEok}억`;
  const temp = tempC == null ? "기록 없음" : `${tempC}°C`;
  return `AI는 ${region.nameKo}을(를) ${shopPart}과 외부 리뷰·블로그 출처 ${reviewPercent}% 중심으로 기억합니다. 최근 아파트 평균 매매가 ${price} · 현재 기온 ${temp}`;
}

export async function loadGeoRound(input: { round: number; seed: string; used?: string[] }): Promise<GeoRoundClues> {
  const used = input.used || [];
  const region = pickRegion(input.seed, used);
  const [shopPack, weather, apt, photo] = await Promise.all([
    loadShopClues(region),
    fetchKmaWeather(region.nx, region.ny),
    fetchMolitAptPrice(region.lawdCd),
    fetchTourSpotPhoto(region.areaCode, region.sigunguCode, region),
  ]);
  const weekStart = shopPack.weekStart;
  return {
    round: input.round,
    token: issueToken(region.regionId, input.round),
    shops: shopPack.shops,
    reviewPercent: shopPack.reviewPercent,
    weather: { tempC: weather.tempC, humidity: weather.humidity, label: weather.label },
    apt: { avgEok: apt.avgEok, tradeCount: apt.tradeCount },
    photo: { imageUrl: photo.imageUrl, typeLabel: photo.typeLabel },
    trait: maskRegionText(region.trait, region),
    candidates: pickCandidates(region, input.seed),
    editionLabel: weekStart ? `${formatEditionKo(weekStart)} 에디션` : "2026년 12월 27일 에디션",
    weekStart,
    genrankHref: genrankCategoryUrl(DEFAULT_LEAF),
    questionUrl: genrankQuestionUrl(shopPack.questionSlug),
    note: shopPack.note,
  };
}

export async function revealGeoGuess(token: string, guessId: string): Promise<GeoGuessResult | null> {
  const parsed = readToken(token);
  const answer = parsed ? geoById(parsed.regionId) : undefined;
  const guess = geoById(guessId);
  if (!parsed || !answer || !guess) return null;
  const [shopPack, weather, apt] = await Promise.all([
    loadShopClues(answer),
    fetchKmaWeather(answer.nx, answer.ny),
    fetchMolitAptPrice(answer.lawdCd),
  ]);
  const km = haversineKm(guess.lat, guess.lng, answer.lat, answer.lng);
  const weekStart = shopPack.weekStart;
  return {
    answerId: answer.regionId,
    answerName: answer.nameKo,
    answerSido: answer.sido,
    lat: answer.lat,
    lng: answer.lng,
    km,
    score: roundScoreOf(guessId, answer.regionId, km),
    fact: factLine(answer, shopPack.shops, shopPack.reviewPercent, apt.avgEok, weather.tempC),
    questionUrl: genrankQuestionUrl(shopPack.questionSlug),
    categoryUrl: genrankCategoryUrl(DEFAULT_LEAF),
    shops: shopPack.shops,
    editionLabel: weekStart ? `${formatEditionKo(weekStart)} 에디션` : "2026년 12월 27일 에디션",
  };
}

export function kstDateSeed(): string {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return `${kst.getUTCFullYear()}-${String(kst.getUTCMonth() + 1).padStart(2, "0")}-${String(kst.getUTCDate()).padStart(2, "0")}`;
}
