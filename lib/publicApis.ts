import { maskRegionText, type RegionGeo } from "./regionGeo";

const TIMEOUT_MS = 4000;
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

function kmaBase() {
  const now = kstParts();
  let hour = now.h;
  const stamp = new Date(Date.UTC(now.y, now.m - 1, now.d, now.h));
  if (now.min < 45) stamp.setUTCHours(stamp.getUTCHours() - 1);
  hour = stamp.getUTCHours();
  return {
    baseDate: `${stamp.getUTCFullYear()}${pad(stamp.getUTCMonth() + 1)}${pad(stamp.getUTCDate())}`,
    baseTime: `${pad(hour)}00`,
  };
}

function recentDealMonths(): string[] {
  const now = kstParts();
  const months: string[] = [];
  const cursor = new Date(Date.UTC(now.y, now.m - 1, 1));
  if (now.d < 12) cursor.setUTCMonth(cursor.getUTCMonth() - 1);
  for (let i = 0; i < 3; i += 1) {
    months.push(`${cursor.getUTCFullYear()}${pad(cursor.getUTCMonth() + 1)}`);
    cursor.setUTCMonth(cursor.getUTCMonth() - 1);
  }
  return months;
}

async function fetchText(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: REVALIDATE },
      headers: { Accept: "application/json, application/xml, text/xml" },
    });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function withKey(base: string, params: Record<string, string>): string | null {
  const key = publicKey();
  if (!key) return null;
  const query = new URLSearchParams(params);
  return `${base}?serviceKey=${encodeURIComponent(key)}&${query.toString()}`;
}

function jsonItems(text: string): Array<Record<string, unknown>> {
  try {
    const parsed = JSON.parse(text) as {
      response?: { body?: { items?: { item?: unknown } | string } };
    };
    const items = parsed.response?.body?.items;
    const item = items && typeof items !== "string" ? items.item : null;
    if (!item) return [];
    return (Array.isArray(item) ? item : [item]) as Array<Record<string, unknown>>;
  } catch {
    return [];
  }
}

function xmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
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

export async function fetchKmaWeather(nx: number, ny: number): Promise<KmaWeather> {
  const base = kmaBase();
  const url = withKey("https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst", {
    pageNo: "1",
    numOfRows: "20",
    dataType: "JSON",
    base_date: base.baseDate,
    base_time: base.baseTime,
    nx: String(nx),
    ny: String(ny),
  });
  if (!url) return WEATHER_FALLBACK;
  const text = await fetchText(url);
  if (!text) return WEATHER_FALLBACK;
  const items = jsonItems(text);
  if (!items.length) return WEATHER_FALLBACK;
  const read = (category: string) => {
    const hit = items.find((row) => String(row.category || "") === category);
    const value = hit ? String(hit.obsrValue ?? "") : "";
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };
  const ptyHit = items.find((row) => String(row.category || "") === "PTY");
  const pty = ptyHit ? String(ptyHit.obsrValue ?? "0") : "0";
  return {
    tempC: read("T1H"),
    humidity: read("REH"),
    pty,
    label: weatherLabel(pty),
  };
}

export async function fetchMolitAptPrice(lawdCd: string): Promise<MolitAptPrice> {
  for (const dealYm of recentDealMonths()) {
    const url = withKey("https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade", {
      LAWD_CD: lawdCd,
      DEAL_YMD: dealYm,
      pageNo: "1",
      numOfRows: "100",
    });
    if (!url) return PRICE_FALLBACK;
    const text = await fetchText(url);
    if (!text || text.includes("SERVICE_KEY_IS_NOT_REGISTERED_ERROR")) return PRICE_FALLBACK;
    const blocks = text.split(/<item>/i).slice(1);
    const amounts: number[] = [];
    for (const block of blocks) {
      const raw = xmlTag(block, "dealAmount").replace(/,/g, "").trim();
      const manwon = Number(raw);
      if (Number.isFinite(manwon) && manwon > 0) amounts.push(manwon);
    }
    if (!amounts.length) continue;
    const avgManwon = amounts.reduce((sum, value) => sum + value, 0) / amounts.length;
    return {
      avgEok: Math.round((avgManwon / 10000) * 10) / 10,
      tradeCount: amounts.length,
      dealYm,
    };
  }
  return PRICE_FALLBACK;
}

async function tourList(path: string, params: Record<string, string>): Promise<Array<Record<string, unknown>>> {
  const url = withKey(`https://apis.data.go.kr/${path}`, {
    MobileOS: "ETC",
    MobileApp: "RankVillage",
    _type: "json",
    numOfRows: "20",
    pageNo: "1",
    ...params,
  });
  if (!url) return [];
  const text = await fetchText(url);
  if (!text) return [];
  return jsonItems(text);
}

function tourImageUrl(row: Record<string, unknown>): string {
  const raw = String(row.firstimage || row.firstimage2 || "").trim();
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("http://")) return `https://${raw.slice("http://".length)}`;
  return raw;
}

function tourHit(items: Array<Record<string, unknown>>): Record<string, unknown> | undefined {
  return items.find((row) => tourImageUrl(row).startsWith("http")) || items[0];
}

export async function fetchTourSpotPhoto(areaCode: string, sigunguCode: string, region?: RegionGeo): Promise<TourSpotPhoto> {
  let items: Array<Record<string, unknown>> = [];
  if (region) {
    items = await tourList("B551011/KorService2/locationBasedList2", {
      mapX: String(region.lng),
      mapY: String(region.lat),
      radius: "5000",
      contentTypeId: "12",
      arrange: "E",
    });
  }
  if (!tourHit(items) || !tourImageUrl(tourHit(items) || {}).startsWith("http")) {
    items = await tourList("B551011/KorService2/areaBasedList2", { areaCode, sigunguCode, arrange: "Q" });
  }
  if (!items.length) items = await tourList("B551011/KorService1/areaBasedList1", { areaCode, sigunguCode, arrange: "Q" });
  if (!tourImageUrl(tourHit(items) || {}).startsWith("http")) {
    const wider = await tourList("B551011/KorService2/areaBasedList2", { areaCode, arrange: "Q" });
    if (wider.length) items = wider;
  }
  const hit = tourHit(items);
  if (!hit) return TOUR_FALLBACK;
  const title = String(hit.title || "이 동네 풍경");
  const image = tourImageUrl(hit);
  return {
    imageUrl: image.startsWith("http") ? image : null,
    typeLabel: contentTypeLabel(String(hit.contenttypeid || "")),
    maskedTitle: region ? maskRegionText(title, region) : title.replace(/.+/g, "이 동네 명소"),
  };
}
