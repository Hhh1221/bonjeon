import { NextResponse } from "next/server";
import { loadRumor } from "@/lib/rumor";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const loaded = await loadRumor(new URL(request.url).searchParams.get("category") || "");
  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, message: loaded.message },
      { status: loaded.status >= 400 && loaded.status < 600 ? loaded.status : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
  // 한쪽만 받은 응답은 오래 남기지 않는다.
  const complete = loaded.data.sources && (loaded.data.twist || !loaded.data.hasFtc);
  return NextResponse.json(loaded, {
    headers: { "Cache-Control": complete ? "public, s-maxage=3600, stale-while-revalidate=86400" : "no-store" },
  });
}
