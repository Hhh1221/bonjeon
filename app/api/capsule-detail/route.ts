import { NextResponse } from "next/server";
import { isCategoryKey } from "@/lib/categories";
import { resolveWeekParam } from "@/lib/dates";
import { loadCapsuleDetails } from "@/lib/machine";

export const runtime = "nodejs";
export const revalidate = 3600;

const CDN_CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";

const ID_OK = /^[A-Za-z0-9._-]{1,80}$/;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const category = url.searchParams.get("category") || "";
  const weekParam = url.searchParams.get("week") || "";
  const dollId = url.searchParams.get("id") || "";

  if (!isCategoryKey(category)) {
    return NextResponse.json(
      { ok: false, message: "이 기계에 없는 카테고리입니다." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  const week = weekParam ? resolveWeekParam(weekParam) : undefined;
  if (weekParam && !week) {
    return NextResponse.json(
      { ok: false, message: "에디션 기록을 확인하지 못했습니다." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (dollId && !ID_OK.test(dollId)) {
    return NextResponse.json(
      { ok: false, message: "이 기계에 없는 인형입니다." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const loaded = await loadCapsuleDetails(category, week || undefined, dollId || undefined);
  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, message: loaded.message, retryAfterSeconds: loaded.retryAfterSeconds },
      {
        status: loaded.status >= 400 && loaded.status < 600 ? loaded.status : 502,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
  return NextResponse.json({ ok: true, ...loaded.data }, { headers: { "Cache-Control": CDN_CACHE } });
}
