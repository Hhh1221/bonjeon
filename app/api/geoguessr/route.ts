import { NextResponse } from "next/server";
import { kstDateSeed, loadGeoRound, revealGeoGuess } from "@/lib/geoguessr";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const round = Math.min(5, Math.max(1, Number(params.get("round") || "1") || 1));
  const used = (params.get("used") || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const seed = params.get("seed") || `${kstDateSeed()}-${round}-${used.join("-") || "start"}`;
  const clues = await loadGeoRound({ round, seed, used });
  return NextResponse.json(
    { ok: true, data: clues },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  let body: { token?: string; guessId?: string } = {};
  try {
    body = (await request.json()) as { token?: string; guessId?: string };
  } catch {
    return NextResponse.json({ ok: false, message: "고른 동네를 다시 확인해 주세요." }, { status: 200 });
  }
  const revealed = await revealGeoGuess(String(body.token || ""), String(body.guessId || ""));
  if (!revealed) {
    return NextResponse.json({ ok: false, message: "이번 라운드 기록을 열지 못했습니다. 다시 찍어 주세요." }, { status: 200 });
  }
  return NextResponse.json({ ok: true, data: revealed }, { headers: { "Cache-Control": "no-store" } });
}
