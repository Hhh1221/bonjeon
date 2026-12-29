import { NextResponse } from "next/server";
import { isCategoryKey } from "@/lib/categories";
import { loadVsRound } from "@/lib/vs";

export const runtime = "nodejs";
export const revalidate = 3600;

const ID_OK = /^[A-Za-z0-9._-]{1,80}$/;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const category = url.searchParams.get("category") || "";
  const leftId = url.searchParams.get("left") || "";
  const rightId = url.searchParams.get("right") || "";
  const ask = url.searchParams.get("ask") || "";
  const seed = url.searchParams.get("seed") || "";

  if (category && !isCategoryKey(category)) {
    return NextResponse.json({ ok: false, message: "이 대결에 없는 카테고리입니다." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  if ((leftId && !ID_OK.test(leftId)) || (rightId && !ID_OK.test(rightId))) {
    return NextResponse.json({ ok: false, message: "이 대결에 없는 브랜드입니다." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const loaded = await loadVsRound({
    category: category || undefined,
    leftId: leftId || undefined,
    rightId: rightId || undefined,
    ask: ask || undefined,
    seed: seed || undefined,
  });
  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, message: loaded.message, retryAfterSeconds: loaded.retryAfterSeconds },
      { status: loaded.status >= 400 && loaded.status < 600 ? loaded.status : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  const round = { ...loaded.data };
  delete (round as { catalog?: unknown }).catalog;
  return NextResponse.json({ ok: true, ...round }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
