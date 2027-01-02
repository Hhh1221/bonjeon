import { maskRegionText, type RegionGeo } from "./regionGeo";

const TIMEOUT_MS = 8000;
const REVALIDATE = 3600;

export interface KmaWeather {
  tempC: number | null;
  humidity: number | null;
  pty: string;
  label: string;
}

export interface MolitAptPrice {
  avgEok: number | null;
  tradeCount: number;
  dealYm: string;
}

export interface TourSpotPhoto {
  imageUrl: string | null;
  typeLabel: string;
  maskedTitle: string;
}

const WEATHER_FALLBACK: KmaWeather = { tempC: null, humidity: null, pty: "0", label: "날씨 기록 없음" };
const PRICE_FALLBACK: MolitAptPrice = { avgEok: null, tradeCount: 0, dealYm: "" };
const TOUR_FALLBACK: TourSpotPhoto = { imageUrl: null, typeLabel: "풍경", maskedTitle: "이 동네 풍경" };

type KeyMode = "auto" | "encoded" | "raw";

function publicKey(): string {
  return (process.env.FTC_DATA_API_KEY || process.env.DATA_GO_KR_API_KEY || "").trim();
}

function weatherLabel(pty: string): string {
  if (pty === "1") return "비";
  if (pty === "2") return "비 또는 눈";
  if (pty === "3") return "눈";
  if (pty === "4") return "소나기";
  if (pty === "5") return "빗방울";
  if (pty === "6") return "빗방울과 눈날림";
  if (pty === "7") return "눈날림";
  return "강수 없음";
}

function kstParts(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return {
    y: kst.getUTCFullYear(),
    m: kst.getUTCMonth() + 1,
    d: kst.getUTCDate(),
    h: kst.getUTCHours(),
    min: kst.getUTCMinutes(),
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function kmaStamp(hoursBack: number) {
  const now = kstParts();
  const stamp = new Date(Date.UTC(now.y, now.m - 1, now.d, now.h));
  stamp.setUTCHours(stamp.getUTCHours() - hoursBack);
  return {
    baseDate: `${stamp.getUTCFullYear()}${pad(stamp.getUTCMonth() + 1)}${pad(stamp.getUTCDate())}`,
    baseTime: `${pad(stamp.getUTCHours())}00`,
  };
}

function kmaFirstHoursBack() {
  return kstParts().min < 45 ? 1 : 0;
}

function recentDealMonths(): string[] {
  const now = kstParts();
  const months: string[] = [];
  const cursor = new Date(Date.UTC(now.y, now.m - 1, 1));
  cursor.setUTCMonth(cursor.getUTCMonth() - 1);
  for (let i = 0; i < 3; i += 1) {
    months.push(`${cursor.getUTCFullYear()}${pad(cursor.getUTCMonth() + 1)}`);
    cursor.setUTCMonth(cursor.getUTCMonth() - 1);
  }
  return months;
}

function encodeServiceKey(key: string, mode: KeyMode): string {
  if (mode === "raw") return key;
  if (mode === "encoded") return encodeURIComponent(key);
  return /%[0-9A-Fa-f]{2}/.test(key) ? key : encodeURIComponent(key);
}

function otherKeyMode(mode: KeyMode, key: string): KeyMode {
  const usedEncoded = encodeServiceKey(key, mode) !== key;
  return usedEncoded ? "raw" : "encoded";
}

function looksLikeAuthError(status: number, text: string): boolean {
  if (status === 401 || status === 403) return true;
  return /SERVICE_KEY_IS_NOT_REGISTERED_ERROR|SERVICE_ACCESS_DENIED|UNAUTHORIZED|NOT_REGISTERED|인증/i.test(text);
}

function looksLikeNoData(text: string): boolean {
  return /NO_DATA|결과.?없음|"resultCode"\s*:\s*"03"|<resultCode>03<\/resultCode>/i.test(text);
}

async function fetchOnce(url: string): Promise<{ status: number; text: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: REVALIDATE },
      headers: { Accept: "application/json, application/xml, text/xml" },
    });
    return { status: response.status, text: await response.text() };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildUrl(base: string, params: Record<string, string>, key: string, mode: KeyMode): string {
  const query = new URLSearchParams(params);
  return `${base}?serviceKey=${encodeServiceKey(key, mode)}&${query.toString()}`;
}

async function fetchPublic(base: string, params: Record<string, string>): Promise<string | null> {
  const key = publicKey();
  if (!key) return null;
  const first = await fetchOnce(buildUrl(base, params, key, "auto"));
  if (first && first.status >= 200 && first.status < 300 && !looksLikeAuthError(first.status, first.text)) {
    return first.text;
  }
  const retryMode = otherKeyMode("auto", key);
  const second = await fetchOnce(buildUrl(base, params, key, retryMode));
  if (!second || second.status < 200 || second.status >= 300) return first?.text || null;
  if (looksLikeAuthError(second.status, second.text)) return first?.text || second.text;
  return second.text;
}

function jsonItems(text: string): Array<Record<string, unknown>> {
  try {
    const parsed = JSON.parse(text) as {
      response?: { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: { item?: unknown } | string } };
    };
    const code = String(parsed.response?.header?.resultCode || "");
    if (code && code !== "00" && code !== "0000") return [];
    const items = parsed.response?.body?.items;
    const item = items && typeof items !== "string" ? items.item : null;
    if (!item) return [];
    return (Array.isArray(item) ? item : [item]) as Array<Record<string, unknown>>;
  } catch {
    return [];
  }
}

function xmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? match[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : "";
}

function contentTypeLabel(code: string): string {
  if (code === "12") return "관광지";
  if (code === "14") return "문화시설";
  if (code === "15") return "축제·공연";
  if (code === "25") return "여행 코스";
  if (code === "28") return "레포츠";
  if (code === "32") return "숙박";
  if (code === "38") return "쇼핑";
  if (code === "39") return "음식점";
  return "풍경";
}

function parseKma(text: string): KmaWeather | null {
  if (!text || looksLikeNoData(text) || looksLikeAuthError(200, text)) return null;
  const items = jsonItems(text);
  if (!items.length) return null;
  const read = (category: string) => {
    const hit = items.find((row) => String(row.category || "") === category);
    const value = hit ? String(hit.obsrValue ?? "") : "";
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };
  const tempC = read("T1H");
  if (tempC == null) return null;
  const ptyHit = items.find((row) => String(row.category || "") === "PTY");
  const pty = ptyHit ? String(ptyHit.obsrValue ?? "0") : "0";
  return {
    tempC,
    humidity: read("REH"),
    pty,
    label: weatherLabel(pty),
  };
}

async function fetchKmaAt(nx: number, ny: number, hoursBack: number): Promise<KmaWeather | null> {
  const base = kmaStamp(hoursBack);
  const text = await fetchPublic("https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst", {
    pageNo: "1",
    numOfRows: "20",
    dataType: "JSON",
    base_date: base.baseDate,
    base_time: base.baseTime,
    nx: String(nx),
    ny: String(ny),
  });
  return text ? parseKma(text) : null;
}

export async function fetchKmaWeather(nx: number, ny: number): Promise<KmaWeather> {
  const first = await fetchKmaAt(nx, ny, kmaFirstHoursBack());
  if (first) return first;
  const retry = await fetchKmaAt(nx, ny, 2);
  return retry || WEATHER_FALLBACK;
}

function parseDealAmounts(text: string): number[] {
  const blocks = text.split(/<item[\s>]/i).slice(1);
  const amounts: number[] = [];
  for (const block of blocks) {
    const raw = xmlTag(block, "dealAmount").replace(/,/g, "").replace(/\s+/g, "");
    const manwon = Number(raw);
    if (Number.isFinite(manwon) && manwon > 0) amounts.push(manwon);
  }
  return amounts;
}

export async function fetchMolitAptPrice(lawdCd: string): Promise<MolitAptPrice> {
  for (const dealYm of recentDealMonths()) {
    const text = await fetchPublic("https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade", {
      LAWD_CD: lawdCd,
      DEAL_YMD: dealYm,
      pageNo: "1",
      numOfRows: "999",
    });
    if (!text || looksLikeAuthError(200, text)) continue;
    const amounts = parseDealAmounts(text);
    if (!amounts.length) continue;
    const total = Number(xmlTag(text, "totalCount"));
    const avgManwon = amounts.reduce((sum, value) => sum + value, 0) / amounts.length;
    return {
      avgEok: Math.round((avgManwon / 10000) * 10) / 10,
      tradeCount: Number.isFinite(total) && total > 0 ? total : amounts.length,
      dealYm,
    };
  }
  return PRICE_FALLBACK;
}

const AREA_NEIGHBORS: Record<string, string[]> = {
  "1": ["2", "31"],
  "2": ["1", "31"],
  "31": ["1", "2"],
  "3": ["8", "34", "33"],
  "8": ["3", "34", "33"],
  "33": ["34", "3", "8"],
  "34": ["3", "8", "33"],
  "4": ["35", "6"],
  "35": ["4", "7"],
  "6": ["7", "36", "4"],
  "7": ["6", "36", "35"],
  "36": ["6", "7", "5"],
  "5": ["37", "38", "3"],
  "37": ["5", "38", "34"],
  "38": ["5", "37", "39"],
  "32": ["31", "1"],
  "39": ["38", "5", "6"],
};

async function tourList(params: Record<string, string>): Promise<Array<Record<string, unknown>>> {
  const text = await fetchPublic("https://apis.data.go.kr/B551011/KorService2/areaBasedList2", {
    MobileOS: "ETC",
    MobileApp: "RankVillage",
    _type: "json",
    numOfRows: "30",
    pageNo: "1",
    arrange: "Q",
    ...params,
  });
  if (!text || looksLikeAuthError(200, text)) return [];
  return jsonItems(text);
}

function httpsImage(raw: string): string {
  const value = raw.trim();
  if (value.startsWith("//")) return `https:${value}`;
  if (value.startsWith("http://")) return `https://${value.slice("http://".length)}`;
  if (value.startsWith("https://")) return value;
  return "";
}

function firstHttpImage(row: Record<string, unknown>): string {
  return httpsImage(String(row.firstimage || "")) || httpsImage(String(row.firstimage2 || ""));
}

const FOODISH_TITLE = /카페|베이커|빵|마카롱|맛집|식당|음식|퀴진|디저트|커피|레스토랑|치킨|고기|횟집|국수|보리밥|주식회사|㈜|\(주\)/;
const INDOOR_TITLE = /박물관|기념관|전시|미술관|체험관|음악관|사진관|문화센터|사리탑|서원|향교|정려|생가|생가터/;
const SCENIC_TITLE = /공원|해변|해수욕|바다|정원|전망|해안|대교|폭포|호수|계곡|항구|등대|둘레길|곶|습지|수목원|휴양림|해맞이/;

function scenicScore(row: Record<string, unknown>): number {
  const title = String(row.title || "");
  if (!firstHttpImage(row) || FOODISH_TITLE.test(title) || INDOOR_TITLE.test(title)) return -1;
  if (/대공원|국가정원|해변|해수욕|전망대|호수공원/.test(title)) return 3;
  return SCENIC_TITLE.test(title) ? 2 : 1;
}

function tourPhotoHit(items: Array<Record<string, unknown>>): Record<string, unknown> | undefined {
  return [...items].sort((a, b) => scenicScore(b) - scenicScore(a)).find((row) => scenicScore(row) > 0);
}

async function tourLocationList(region: RegionGeo): Promise<Array<Record<string, unknown>>> {
  const text = await fetchPublic("https://apis.data.go.kr/B551011/KorService2/locationBasedList2", {
    MobileOS: "ETC",
    MobileApp: "RankVillage",
    _type: "json",
    numOfRows: "30",
    pageNo: "1",
    arrange: "E",
    contentTypeId: "12",
    mapX: String(region.lng),
    mapY: String(region.lat),
    radius: "18000",
  });
  if (!text || looksLikeAuthError(200, text)) return [];
  return jsonItems(text);
}

async function tourHit(params: Record<string, string>): Promise<Record<string, unknown> | undefined> {
  const first = tourPhotoHit(await tourList(params));
  if (first) return first;
  return tourPhotoHit(await tourList({ ...params, pageNo: "2" }));
}

async function tourScenicHit(params: Record<string, string>): Promise<Record<string, unknown> | undefined> {
  return (await tourHit({ ...params, contentTypeId: "12" })) || (await tourHit({ ...params, contentTypeId: "28" }));
}

export async function fetchTourSpotPhoto(areaCode: string, sigunguCode: string, region?: RegionGeo): Promise<TourSpotPhoto> {
  let hit = region ? tourPhotoHit(await tourLocationList(region)) : undefined;
  if (!hit) hit = sigunguCode ? await tourScenicHit({ areaCode, sigunguCode }) : undefined;
  if (!hit) hit = await tourScenicHit({ areaCode });
  if (!hit) hit = sigunguCode ? await tourHit({ areaCode, sigunguCode }) : undefined;
  if (!hit) hit = await tourHit({ areaCode });
  if (!hit) {
    for (const neighbor of AREA_NEIGHBORS[areaCode] || []) {
      hit = (await tourScenicHit({ areaCode: neighbor })) || (await tourHit({ areaCode: neighbor }));
      if (hit) break;
    }
  }
  if (!hit) hit = (await tourScenicHit({ areaCode: "1" })) || (await tourHit({ areaCode: "1" }));
  if (!hit) return TOUR_FALLBACK;
  const title = String(hit.title || "이 동네 풍경");
  return {
    imageUrl: firstHttpImage(hit),
    typeLabel: contentTypeLabel(String(hit.contenttypeid || "")),
    maskedTitle: region ? maskRegionText(title, region) : title.replace(/.+/g, "이 동네 명소"),
  };
}
