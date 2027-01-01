import { NextResponse } from "next/server";
import { CLAW_LOCAL_DEFAULT, loadClawLocal } from "@/lib/clawLocal";
import { geoById } from "@/lib/regionGeo";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const regionId = new URL(request.url).searchParams.get("region") || CLAW_LOCAL_DEFAULT;
  if (!geoById(regionId)) {
    return NextResponse.json({ ok: false, message: "이 지역은 목록에 없습니다. 다른 동네를 골라 주세요." }, { status: 200 });
  }
  try {
    const data = await loadClawLocal(regionId);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, message: "이 동네 기록을 받지 못했습니다. 다시 시도해 주세요." }, { status: 200 });
  }
}
