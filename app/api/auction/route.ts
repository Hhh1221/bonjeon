import { NextResponse } from "next/server";
import { AUCTION_ROUNDS, loadAuctionBlind, revealAuction } from "@/lib/auction";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const round = Math.min(AUCTION_ROUNDS, Math.max(1, Number(params.get("round") || "1") || 1));
  const used = (params.get("used") || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const data = await loadAuctionBlind(round, used);
  if (!data) {
    return NextResponse.json({ ok: false, message: "이번 라운드 매물을 받지 못했습니다. 다시 시도해 주세요." }, { status: 200 });
  }
  return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let body: { token?: string; bid?: number } = {};
  try {
    body = (await request.json()) as { token?: string; bid?: number };
  } catch {
    return NextResponse.json({ ok: false, message: "입찰 내용을 다시 확인해 주세요." }, { status: 200 });
  }
  const revealed = await revealAuction(String(body.token || ""), Number(body.bid || 0));
  if (!revealed) {
    return NextResponse.json({ ok: false, message: "매물 정체를 열지 못했습니다. 다시 시도해 주세요." }, { status: 200 });
  }
  return NextResponse.json({ ok: true, data: revealed }, { headers: { "Cache-Control": "no-store" } });
}
