import { NextResponse } from "next/server";
import { isCategoryKey, MACHINE_CATEGORIES } from "@/lib/categories";
import { getRankings, latestCompletedWeekStart } from "@/lib/genrank";
import { loadCatalog } from "@/lib/machine";

export const runtime = "nodejs";
export const revalidate = 3600;

async function resolveCategory(value: string) {
  if (isCategoryKey(value)) return value;
  const featured = MACHINE_CATEGORIES.find((item) => item.name === value || item.tab === value);
  if (featured) return featured.key;
  const catalog = await loadCatalog();
  return catalog.find((item) => item.name === value || item.key === value)?.key || "";
}

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("category") || "";
  if (!requested || requested.length > 80 || /[/?#\\]/.test(requested)) {
    return NextResponse.json({ ok: false, message: "이 기록에 없는 카테고리입니다." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const category = await resolveCategory(requested);
  if (!category) {
    return NextResponse.json({ ok: false, message: "이 기록에 없는 카테고리입니다." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const latest = await latestCompletedWeekStart();
  if (!latest.ok) {
    return NextResponse.json({ ok: false, message: latest.message }, { status: latest.status, headers: { "Cache-Control": "no-store" } });
  }
  // 기계·순위 대결과 같은 24위 응답을 써서, 이미 본 카테고리는 새 호출 없이 답한다.
  const rankings = await getRankings(category, latest.data);
  if (!rankings.ok) {
    return NextResponse.json(
      { ok: false, message: rankings.message, retryAfterSeconds: rankings.retryAfterSeconds },
      { status: rankings.status >= 400 && rankings.status < 600 ? rankings.status : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(
    {
      ok: true,
      category,
      weekStart: rankings.data.week_start || latest.data,
      rankings: rankings.data.rankings.map((row) => ({
        id: row.id,
        rank: row.rank,
        previousRank: row.previous_rank,
      })),
    },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
