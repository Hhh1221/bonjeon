import { NextResponse } from "next/server";
import { DEFAULT_LEAF, DEFAULT_REGION, loadLocalBias } from "@/lib/localBias";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const loaded = await loadLocalBias(params.get("region") || DEFAULT_REGION, params.get("leaf") || DEFAULT_LEAF);
  if (!loaded.ok) {
    return NextResponse.json({ ok: false, message: loaded.message }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(loaded, {
    headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
