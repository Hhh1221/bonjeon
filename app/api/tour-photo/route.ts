import { NextResponse } from "next/server";

export const runtime = "nodejs";

const ALLOWED_HOST = "tong.visitkorea.or.kr";
const TIMEOUT_MS = 8000;

function safePhotoUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:") parsed.protocol = "https:";
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== ALLOWED_HOST) return null;
    if (parsed.username || parsed.password) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url") || "";
  const target = safePhotoUrl(raw);
  if (!target) {
    return NextResponse.json({ ok: false, message: "이 사진 주소는 열 수 없습니다." }, { status: 400 });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const upstream = await fetch(target.toString(), {
      signal: controller.signal,
      headers: { Accept: "image/avif,image/webp,image/*,*/*;q=0.8" },
      redirect: "follow",
      next: { revalidate: 3600 },
    });
    const finalHost = new URL(upstream.url).hostname;
    if (!upstream.ok || finalHost !== ALLOWED_HOST) {
      return NextResponse.json({ ok: false, message: "관광공사 사진을 받지 못했습니다." }, { status: 502 });
    }
    const bytes = await upstream.arrayBuffer();
    const type = upstream.headers.get("content-type") || "image/jpeg";
    if (!type.startsWith("image/")) {
      return NextResponse.json({ ok: false, message: "관광공사 사진을 받지 못했습니다." }, { status: 502 });
    }
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return NextResponse.json({ ok: false, message: "관광공사 사진을 받지 못했습니다." }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
