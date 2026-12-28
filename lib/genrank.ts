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
  RunsResponse,
} from "./types";

const BASE = "https://www.genrank.com/api/v2";
const FETCH_TIMEOUT_MS = 12000;

let minuteStamps: number[] = [];
const inflight = new Map<string, Promise<LoadResult<unknown>>>();
let slotChain = Promise.resolve();

function pruneMinute(): void {
  const now = Date.now();
  minuteStamps = minuteStamps.filter((t) => now - t < 60_000);
}

function localMinuteBudget(): number {
  return isSundayKst() ? 6 : 8;
}

async function waitForLocalSlot(): Promise<void> {
  pruneMinute();
  if (minuteStamps.length < localMinuteBudget()) return;
  const wait = 60_000 - (Date.now() - minuteStamps[0]) + 50;
  await new Promise((resolve) => setTimeout(resolve, Math.min(Math.max(wait, 250), 15_000)));
}

async function reserveLocalSlot(): Promise<void> {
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
  options: { revalidateSeconds: number; allowStaleOnError?: boolean },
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
  const pending = inflight.get(cacheKey) as Promise<LoadResult<T>> | undefined;
  if (pending) return pending;

  const request = loadCachedOrFetch<T>(cacheKey, pathname, params, options);
  inflight.set(cacheKey, request as Promise<LoadResult<unknown>>);
  try {
    return await request;
  } finally {
    if (inflight.get(cacheKey) === request) inflight.delete(cacheKey);
  }
}

async function loadCachedOrFetch<T>(
  cacheKey: string,
  pathname: string,
  params: URLSearchParams,
  options: { revalidateSeconds: number; allowStaleOnError?: boolean },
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
  options: { revalidateSeconds: number; allowStaleOnError?: boolean },
): Promise<LoadResult<T>> {
  const key = apiKey();
  if (!key) {
    noStore();
    return fail(401, "MISSING_KEY");
  }

  await reserveLocalSlot();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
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

export async function getRuns(): Promise<LoadResult<RunsResponse>> {
  const result = await genrankGet<RunsResponse>("/runs", { weeks: 6, scope: "national" }, { revalidateSeconds: runsTtl() });
  if (result.ok) {
    const completed = result.data.runs
      .filter((run) => run.status === "completed")
      .sort((a, b) => (a.week_start < b.week_start ? 1 : -1))[0];
    if (completed) setLatestCompletedWeek(completed.week_start);
  }
  return result;
}

export async function latestCompletedWeekStart(): Promise<LoadResult<string>> {
  const runs = await getRuns();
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

export async function getCategories(): Promise<LoadResult<CategoriesResponse>> {
  await getRuns();
  return genrankGet<CategoriesResponse>("/categories", { limit: 1000 }, { revalidateSeconds: dataTtl() });
}

export async function getRankings(category: string, week?: string, limit = 24): Promise<LoadResult<CategoryRankingsResponse>> {
  await getRuns();
  return genrankGet<CategoryRankingsResponse>(
    `/categories/${encodeURIComponent(category)}/rankings`,
    { week, limit },
    { revalidateSeconds: dataTtl() },
  );
}

export async function getGraph(category: string): Promise<LoadResult<CategoryGraphResponse>> {
  await getRuns();
  return genrankGet<CategoryGraphResponse>(
    `/categories/${encodeURIComponent(category)}/graph`,
    { nodes: 50, min_answers: 2, domains: 10 },
    { revalidateSeconds: dataTtl() },
  );
}

export async function getMatrix(category: string): Promise<LoadResult<CategoryMatrixResponse>> {
  await getRuns();
  return genrankGet<CategoryMatrixResponse>(
    `/categories/${encodeURIComponent(category)}/matrix`,
    { limit: 50 },
    { revalidateSeconds: dataTtl() },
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

export async function getCitations(category: string, week?: string): Promise<LoadResult<CategoryCitationsResponse>> {
  await getRuns();
  return genrankGet<CategoryCitationsResponse>(
    `/categories/${encodeURIComponent(category)}/citations`,
    { week, limit: 20, urls: 3 },
    { revalidateSeconds: dataTtl() },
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
