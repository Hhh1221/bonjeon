import { NextResponse } from "next/server";

export const runtime = "nodejs";

const hits = new Map<string, number>();
const COOLDOWN_MS = 30_000;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  let body: { message?: string } = {};
  try {
    body = (await request.json()) as { message?: string };
  } catch {
    return NextResponse.json({ ok: false, message: "보낼 내용을 읽지 못했습니다." }, { status: 400 });
  }

  const message = String(body.message || "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, 300);
  if (!message) {
    return NextResponse.json({ ok: false, message: "한 줄을 적어 주세요." }, { status: 400 });
  }

  const ip = clientIp(request);
  const last = hits.get(ip) || 0;
  if (Date.now() - last < COOLDOWN_MS) {
    return NextResponse.json({ ok: false, message: "잠시 뒤에 다시 보내 주세요." }, { status: 429 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    return NextResponse.json({
      ok: false,
      message: "지금은 문의 전송이 준비되지 않았습니다. 카카오톡 오픈채팅으로 남겨 주세요.",
    });
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: `순위뽑기 문의\n${message}`,
      }),
    });
    if (!response.ok) {
      return NextResponse.json({ ok: false, message: "전송이 되지 않았습니다. 잠시 후 다시 시도해 주세요." }, { status: 502 });
    }
    hits.set(ip, Date.now());
    return NextResponse.json({ ok: true, message: "제작자에게 전달했습니다." });
  } catch {
    return NextResponse.json({ ok: false, message: "전송이 되지 않았습니다. 잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
