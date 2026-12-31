import { NextResponse } from "next/server";
import { loadGap } from "@/lib/gap";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const loaded = await loadGap(new URL(request.url).searchParams.get("category") || "");
  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, message: loaded.message },
      { status: loaded.status >= 400 && loaded.status < 600 ? loaded.status : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  const complete = !loaded.data.hasFtc || Boolean(loaded.data.twist);
  return NextResponse.json(loaded, {
    headers: { "Cache-Control": complete ? "public, s-maxage=3600, stale-while-revalidate=86400" : "no-store" },
  });
}
