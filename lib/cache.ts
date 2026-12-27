import { mkdir, readFile, writeFile } from "fs/promises";
import os from "os";
import path from "path";

export interface CacheRecord<T> {
  savedAt: number;
  /** GenRank 측정 주(week_start). 새 주 응답이 오면 이 값으로 캐시 유효성을 가린다. */
  weekStart: string | null;
  etag: string | null;
  staleAt: string | null;
  body: T;
}

const memory = new Map<string, CacheRecord<unknown>>();
const LOCAL_CACHE_DIR = path.join(process.cwd(), ".cache", "genrank");
const TMP_CACHE_DIR = path.join(os.tmpdir(), "genrank-cache");

function fileFor(dir: string, key: string): string {
  const safe = Buffer.from(key).toString("base64url");
  return path.join(dir, `${safe}.json`);
}

async function readFromDir<T>(dir: string, key: string): Promise<CacheRecord<T> | null> {
  try {
    const raw = await readFile(fileFor(dir, key), "utf8");
    return JSON.parse(raw) as CacheRecord<T>;
  } catch {
    return null;
  }
}

async function writeToDir<T>(dir: string, key: string, record: CacheRecord<T>): Promise<boolean> {
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(fileFor(dir, key), JSON.stringify(record), "utf8");
    return true;
  } catch {
    return false;
  }
}

export async function readCache<T>(key: string): Promise<CacheRecord<T> | null> {
  const hit = memory.get(key) as CacheRecord<T> | undefined;
  if (hit) return hit;
  const local = await readFromDir<T>(LOCAL_CACHE_DIR, key);
  if (local) {
    memory.set(key, local);
    return local;
  }
  const tmp = await readFromDir<T>(TMP_CACHE_DIR, key);
  if (tmp) {
    memory.set(key, tmp);
    return tmp;
  }
  return null;
}

export async function writeCache<T>(key: string, record: CacheRecord<T>): Promise<void> {
  memory.set(key, record);
  const wroteLocal = await writeToDir(LOCAL_CACHE_DIR, key, record);
  if (wroteLocal) return;
  await writeToDir(TMP_CACHE_DIR, key, record);
}

export function cacheAgeMs(record: CacheRecord<unknown>): number {
  return Date.now() - record.savedAt;
}

let latestCompletedWeek: string | null = null;

export function getLatestCompletedWeek(): string | null {
  return latestCompletedWeek;
}

export function setLatestCompletedWeek(week: string | null): void {
  latestCompletedWeek = week;
}
