import { unstable_noStore as noStore } from "next/cache";
import { cacheAgeMs, getLatestCompletedWeek, readCache, setLatestCompletedWeek, writeCache } from "./cache";
import { koreanError } from "./copy";
import { isSundayKst } from "./dates";
import type {
  CategoriesResponse,
  CategoryCitationsResponse,
  CategoryGraphResponse,
  CategoryHistoryResponse,
  CategoryMatrixResponse,
  CategoryRankingsResponse,
  EntityOverviewResponse,
  GenRankErrorBody,
  LoadResult,
  QuestionResultsResponse,
  RegionsResponse,
  RunsResponse,
} from "./types";

const BASE = "https://www.genrank.com/api/v2";
const FETCH_TIMEOUT_MS = 12000;
/** 기계 전환용 호출은 화면의 10초 제한보다 먼저 끝나야 한다. 저장된 기록이 있으면 더 빨리 그쪽으로 넘어간다. */
const URGENT_TIMEOUT_MS = 8000;
const URGENT_TIMEOUT_WITH_CACHE_MS = 3000;

interface GetOptions {
  revalidateSeconds: number;
  allowStaleOnError?: boolean;
  /** true면 분당 호출 줄을 기다리지 않는다. 기계 화면에 꼭 필요한 호출에만 쓴다. */
  urgent?: boolean;
}

let minuteStamps: number[] = [];
const inflight = new Map<string, Promise<LoadResult<unknown>>>();
let slotChain = Promise.resolve();
let keyMinuteLimit = 0;

function pruneMinute(): void {
  const now = Date.now();
  minuteStamps = minuteStamps.filter((t) => now - t < 60_000);
}

function localMinuteBudget(): number {
  const base = isSundayKst() ? 6 : 8;
  // 서버가 알려 준 키 한도의 60%까지만 뒤쪽 호출에 쓰고 나머지는 기계 전환 몫으로 남긴다.
  return Math.max(base, Math.floor(keyMinuteLimit * 0.6));
}

async function waitForLocalSlot(): Promise<void> {
  pruneMinute();
  if (minuteStamps.length < localMinuteBudget()) return;
  const wait = 60_000 - (Date.now() - minuteStamps[0]) + 50;
  await new Promise((resolve) => setTimeout(resolve, Math.min(Math.max(wait, 250), 15_000)));
}

async function reserveLocalSlot(urgent: boolean): Promise<void> {
  if (urgent) {
    minuteStamps.push(Date.now());
    return;
  }
  const run = slotChain.then(async () => {
    await waitForLocalSlot();
    minuteStamps.push(Date.now());
  });
  slotChain = run.catch(() => undefined);
  await run;
}

function apiKey(): string | null {
  const key = process.env.GENRANK_API_KEY?.trim();
  return key ? key : null;
}

function fail(status: number, code: string, retryAfterSeconds?: number): LoadResult<never> {
  return {
    ok: false,
    status,
    code,
    message: koreanError(code),
    retryAfterSeconds,
  };
}

async function genrankGet<T>(
  pathname: string,
  query: Record<string, string | number | undefined>,
  options: GetOptions,
): Promise<LoadResult<T>> {
  const key = apiKey();
  if (!key) {
    noStore();
    return fail(401, "MISSING_KEY");
  }

  const params = new URLSearchParams();
  params.set("language", "ko");
  for (const [name, value] of Object.entries(query)) {
    if (value === undefined || value === "") continue;
    params.set(name, String(value));
  }
  const cacheKey = `${pathname}?${params.toString()}`;
  // 급한 호출은 줄 서 있는 같은 호출에 묶이지 않고, 뒤쪽 호출은 급한 호출의 결과를 같이 쓴다.
  const urgentKey = `urgent:${cacheKey}`;
  const pending = (inflight.get(urgentKey) || (options.urgent ? undefined : inflight.get(cacheKey))) as Promise<LoadResult<T>> | undefined;
  if (pending) return pending;

  const inflightKey = options.urgent ? urgentKey : cacheKey;
  const request = loadCachedOrFetch<T>(cacheKey, pathname, params, options);
  inflight.set(inflightKey, request as Promise<LoadResult<unknown>>);
  try {
    return await request;
  } finally {
    if (inflight.get(inflightKey) === request) inflight.delete(inflightKey);
  }
}

async function loadCachedOrFetch<T>(
  cacheKey: string,
  pathname: string,
  params: URLSearchParams,
  options: GetOptions,
): Promise<LoadResult<T>> {
  const cached = await readCache<T>(cacheKey);
  const latestWeek = getLatestCompletedWeek();
  const cacheFresh =
    cached &&
    cacheAgeMs(cached) < options.revalidateSeconds * 1000 &&
    (!latestWeek || !cached.weekStart || cached.weekStart === latestWeek || pathname === "/runs");

  if (cached && (cacheFresh || isSundayKst())) {
    return {
      ok: true,
      data: cached.body,
      staleAt: cached.staleAt || (isSundayKst() && !cacheFresh ? new Date(cached.savedAt).toISOString() : undefined),
    };
  }

  return fetchFresh<T>(cacheKey, pathname, params, cached, options);
}

async function fetchFresh<T>(
  cacheKey: string,
  pathname: string,
  params: URLSearchParams,
  cached: Awaited<ReturnType<typeof readCache<T>>>,
  options: GetOptions,
): Promise<LoadResult<T>> {
  const key = apiKey();
  if (!key) {
    noStore();
    return fail(401, "MISSING_KEY");
  }

  await reserveLocalSlot(Boolean(options.urgent));

  const controller = new AbortController();
  const timeoutMs = !options.urgent ? FETCH_TIMEOUT_MS : cached ? URGENT_TIMEOUT_WITH_CACHE_MS : URGENT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
    };
    if (cached?.etag) headers["If-None-Match"] = cached.etag;

    const response = await fetch(`${BASE}${pathname}?${params.toString()}`, {
      method: "GET",
      headers,
      signal: controller.signal,
      next: { revalidate: options.revalidateSeconds },
    });

    const minuteLimit = Number(response.headers.get("X-RateLimit-Limit") || "0");
    if (Number.isFinite(minuteLimit) && minuteLimit > 0) keyMinuteLimit = minuteLimit;
    const staleHeader = response.headers.get("X-GenRank-Stale");
    const etag = response.headers.get("ETag");
    const retryAfter = Number(response.headers.get("Retry-After") || "0") || undefined;

    if (response.status === 304 && cached) {
      await writeCache(cacheKey, { ...cached, savedAt: Date.now(), etag: etag || cached.etag });
      return { ok: true, data: cached.body, staleAt: cached.staleAt || undefined };
    }

    const text = await response.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!response.ok) {
      const body = (json || {}) as GenRankErrorBody;
      const code = body.code || (response.status === 429 ? "RATE_LIMITED" : response.status === 503 ? "UNAVAILABLE" : "HTTP_ERROR");
      if (cached && (options.allowStaleOnError ?? true)) {
        return { ok: true, data: cached.body, staleAt: cached.staleAt || new Date(cached.savedAt).toISOString() };
      }
      return fail(response.status, code, retryAfter || body.retry_after_seconds);
    }

    const data = json as T;
    const weekStart =
      data && typeof data === "object" && data !== null && "week_start" in data
        ? ((data as { week_start?: string | null }).week_start ?? null)
        : data && typeof data === "object" && data !== null && "meta" in data
          ? ((data as { meta?: { week_start?: string | null } }).meta?.week_start ?? null)
          : null;

    await writeCache(cacheKey, {
      savedAt: Date.now(),
      weekStart,
      etag,
      staleAt: staleHeader,
      body: data,
    });
    return { ok: true, data, staleAt: staleHeader || undefined };
  } catch (error) {
    if (cached) {
      return { ok: true, data: cached.body, staleAt: cached.staleAt || new Date(cached.savedAt).toISOString() };
    }
    if (error instanceof Error && error.name === "AbortError") {
      return fail(504, "TIMEOUT");
    }
    return fail(503, "UNAVAILABLE");
  } finally {
    clearTimeout(timer);
  }
}

function runsTtl(): number {
  return isSundayKst() ? 180 : 90;
}

function dataTtl(): number {
  return isSundayKst() ? 60 * 60 * 6 : 60 * 60;
}

export async function getRuns(urgent = false): Promise<LoadResult<RunsResponse>> {
  const result = await genrankGet<RunsResponse>("/runs", { weeks: 6, scope: "national" }, { revalidateSeconds: runsTtl(), urgent });
  if (result.ok) {
    const completed = result.data.runs
      .filter((run) => run.status === "completed")
      .sort((a, b) => (a.week_start < b.week_start ? 1 : -1))[0];
    if (completed) setLatestCompletedWeek(completed.week_start);
  }
  return result;
}

export async function latestCompletedWeekStart(urgent = false): Promise<LoadResult<string>> {
  const runs = await getRuns(urgent);
  if (!runs.ok) return runs;
  const completed = runs.data.runs
    .filter((run) => run.status === "completed")
    .sort((a, b) => (a.week_start < b.week_start ? 1 : -1))[0];
  if (!completed) {
    const fallback = runs.data.meta.week_start;
    if (fallback) return { ok: true, data: fallback, staleAt: runs.staleAt };
    return fail(503, "UNAVAILABLE");
  }
  return { ok: true, data: completed.week_start, staleAt: runs.staleAt };
}

export async function getCategories(urgent = false): Promise<LoadResult<CategoriesResponse>> {
  await getRuns(urgent);
  return genrankGet<CategoriesResponse>("/categories", { limit: 1000 }, { revalidateSeconds: dataTtl(), urgent });
}

export async function getRegions(urgent = false): Promise<LoadResult<RegionsResponse>> {
  await getRuns(urgent);
  return genrankGet<RegionsResponse>("/regions", {}, { revalidateSeconds: dataTtl(), urgent });
}

export async function getRankings(category: string, week?: string, limit = 24, urgent = false): Promise<LoadResult<CategoryRankingsResponse>> {
  await getRuns(urgent);
  return genrankGet<CategoryRankingsResponse>(
    `/categories/${encodeURIComponent(category)}/rankings`,
    { week, limit },
    { revalidateSeconds: dataTtl(), urgent },
  );
}

export async function getGraph(category: string, urgent = false): Promise<LoadResult<CategoryGraphResponse>> {
  await getRuns(urgent);
  return genrankGet<CategoryGraphResponse>(
    `/categories/${encodeURIComponent(category)}/graph`,
    { nodes: 50, min_answers: 2, domains: 10 },
    { revalidateSeconds: dataTtl(), urgent },
  );
}

export async function getMatrix(category: string, urgent = false): Promise<LoadResult<CategoryMatrixResponse>> {
  await getRuns(urgent);
  return genrankGet<CategoryMatrixResponse>(
    `/categories/${encodeURIComponent(category)}/matrix`,
    { limit: 50 },
    { revalidateSeconds: dataTtl(), urgent },
  );
}

export async function getCategoryHistory(category: string, weeks = 8, top = 20): Promise<LoadResult<CategoryHistoryResponse>> {
  await getRuns();
  return genrankGet<CategoryHistoryResponse>(
    `/categories/${encodeURIComponent(category)}/history`,
    { weeks, top },
    { revalidateSeconds: dataTtl() },
  );
}

export async function getCitations(category: string, week?: string, urgent = false): Promise<LoadResult<CategoryCitationsResponse>> {
  await getRuns(urgent);
  return genrankGet<CategoryCitationsResponse>(
    `/categories/${encodeURIComponent(category)}/citations`,
    { week, limit: 20, urls: 3 },
    { revalidateSeconds: dataTtl(), urgent },
  );
}

export async function getEntityOverview(id: string): Promise<LoadResult<EntityOverviewResponse>> {
  await getRuns();
  return genrankGet<EntityOverviewResponse>(`/entities/${encodeURIComponent(id)}/overview`, {}, { revalidateSeconds: dataTtl() });
}

export async function getQuestionResults(slug: string, week?: string): Promise<LoadResult<QuestionResultsResponse>> {
  await getRuns();
  return genrankGet<QuestionResultsResponse>(`/questions/${encodeURIComponent(slug)}/results`, { week }, { revalidateSeconds: dataTtl() });
}

export interface CategoryQuestionsResponse {
  meta: { week_start: string | null };
  category: { key: string; name_ko: string | null; name_en: string };
  questions: Array<{ slug: string; text: string; status: string }>;
}

export async function getCategoryQuestions(category: string): Promise<LoadResult<CategoryQuestionsResponse>> {
  await getRuns();
  return genrankGet<CategoryQuestionsResponse>(
    `/categories/${encodeURIComponent(category)}/questions`,
    { limit: 8 },
    { revalidateSeconds: dataTtl() },
  );
}
