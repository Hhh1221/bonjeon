import { NextResponse } from "next/server";
import { knownMarbleRegion, loadMarbleTown } from "@/lib/marble";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const regionId = new URL(request.url).searchParams.get("regionId") || "";
  if (!knownMarbleRegion(regionId)) {
    return NextResponse.json({ ok: false, message: "이 동네는 보드에 없습니다. 다른 칸을 골라 주세요." }, { status: 200 });
  }
  try {
    const data = await loadMarbleTown(regionId);
    if (!data) {
      return NextResponse.json({ ok: false, message: "이 동네 기록을 받지 못했습니다. 다시 시도해 주세요." }, { status: 200 });
    }
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, message: "이 동네 기록을 받지 못했습니다. 다시 시도해 주세요." }, { status: 200 });
  }
}
