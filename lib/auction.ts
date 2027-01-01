import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { formatEditionKo } from "./dates";
import { loadBonjeonBrands } from "./bonjeon";
import { paybackMonths, type BonjeonBrand } from "./bonjeonCalc";
import { getCitations, getMatrix, latestCompletedWeekStart } from "./genrank";
import { within } from "./machine";
import { genrankBrandUrl, genrankCategoryUrl } from "./urls";
import { AUCTION_ROUNDS, type AuctionBlind, type AuctionReveal } from "./auctionShared";

export { AUCTION_BIDS, AUCTION_ROUNDS, AUCTION_SEED } from "./auctionShared";
export type { AuctionBlind, AuctionReveal } from "./auctionShared";

const CATEGORY_NAME: Record<string, string> = {
  "places-cafes": "카페 및 베이커리",
  "services-restaurant-brands": "외식 프랜차이즈",
  "places-dining": "식당",
};

function secret(): string {
  return process.env.GENRANK_API_KEY || process.env.FTC_DATA_API_KEY || "rankvillage-auction";
}

function tokenKey(): Buffer {
  return createHash("sha256").update(secret()).digest();
}

function issueToken(brandId: string, round: number, categoryKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenKey(), iv);
  const payload = JSON.stringify({ brandId, round, categoryKey, exp: Date.now() + 6 * 60 * 60 * 1000 });
  const enc = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url");
}

function readToken(token: string): { brandId: string; round: number; categoryKey: string } | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", tokenKey(), iv);
    decipher.setAuthTag(tag);
    const parsed = JSON.parse(Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8")) as {
      brandId?: string;
      round?: number;
      categoryKey?: string;
      exp?: number;
    };
    const round = Number(parsed.round);
    if (!parsed.brandId || !parsed.categoryKey || !Number.isInteger(round) || round < 1 || round > AUCTION_ROUNDS) return null;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { brandId: parsed.brandId, round, categoryKey: parsed.categoryKey };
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

function kstDateSeed(): string {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return `${kst.getUTCFullYear()}-${String(kst.getUTCMonth() + 1).padStart(2, "0")}-${String(kst.getUTCDate()).padStart(2, "0")}`;
}

function blogPercent(domains: Array<{ domain: string }>): number {
  if (!domains.length) return 0;
  const blog = domains.filter((item) => /blog\.|tistory|blogspot|brunch/.test(item.domain)).length;
  return Math.round((blog * 100) / domains.length);
}

async function catalog(): Promise<{ weekStart: string; brands: BonjeonBrand[] }> {
  const latest = await latestCompletedWeekStart(true);
  const weekStart = latest.ok ? latest.data : "";
  const brands = weekStart
    ? await loadBonjeonBrands(["places-cafes", "services-restaurant-brands", "places-dining"], weekStart)
    : [];
  return { weekStart, brands: brands.filter((brand) => brand.startupThousand > 0) };
}

function pickBrand(brands: BonjeonBrand[], round: number, used: string[]): BonjeonBrand | null {
  const pool = brands.filter((brand) => !used.includes(brand.id));
  const list = pool.length ? pool : brands;
  if (!list.length) return null;
  return list[hashSeed(`${kstDateSeed()}-auction-${round}`) % list.length];
}

export async function loadAuctionBlind(round: number, used: string[] = []): Promise<AuctionBlind | null> {
  const { weekStart, brands } = await catalog();
  const brand = pickBrand(brands, round, used);
  if (!brand) return null;
  const [matrix, citations] = await Promise.all([
    within(getMatrix(brand.categoryKey, true), 7000),
    within(getCitations(brand.categoryKey, weekStart || undefined, true), 7000),
  ]);
  const row = matrix?.ok ? matrix.data.rows.find((item) => item.id === brand.id) : null;
  const mentionLabel = row
    ? `AI ${row.total.mentions}/${row.total.trials}`
    : `순위 ${brand.rank}위`;
  return {
    round,
    token: issueToken(brand.id, round, brand.categoryKey),
    categoryKey: brand.categoryKey,
    categoryName: CATEGORY_NAME[brand.categoryKey] || brand.categoryKey,
    rank: brand.rank,
    mentionLabel,
    blogPercent: citations?.ok ? blogPercent(citations.data.domains || []) : 0,
    editionLabel: weekStart ? `${formatEditionKo(weekStart)} 에디션` : "2026년 12월 27일 에디션",
    weekStart,
    categoryUrl: genrankCategoryUrl(brand.categoryKey),
  };
}

export async function revealAuction(token: string, bid: number): Promise<AuctionReveal | null> {
  const parsed = readToken(token);
  if (!parsed) return null;
  const { weekStart, brands } = await catalog();
  const brand = brands.find((item) => item.id === parsed.brandId);
  if (!brand) return null;
  const startupWon = Math.round(brand.startupThousand * 1000);
  const months = paybackMonths(brand.startupThousand, brand.avgSalesThousand, 0.15);
  const monthsSafe = months == null ? 36 : months;
  const valueWon = Math.max(10_000_000, Math.round(startupWon * (1.15 - Math.min(brand.exitRate, 0.4)) * (24 / Math.max(monthsSafe, 8))));
  const paid = Number.isFinite(bid) && bid > 0 ? bid : 0;
  return {
    round: parsed.round,
    brandId: brand.id,
    brandName: brand.name,
    categoryKey: brand.categoryKey,
    categoryName: CATEGORY_NAME[brand.categoryKey] || brand.categoryKey,
    rank: brand.rank,
    startupWon,
    exitRate: brand.exitRate,
    closed: brand.closed,
    nameChanged: brand.nameChanged,
    paybackMonths: months == null ? null : Math.round(months),
    bid: paid,
    valueWon,
    pnl: paid ? valueWon - paid : 0,
    brandUrl: brand.genrankUrl || genrankBrandUrl(brand.id),
    categoryUrl: genrankCategoryUrl(brand.categoryKey),
    editionLabel: weekStart ? `${formatEditionKo(weekStart)} 에디션` : "2026년 12월 27일 에디션",
  };
}
