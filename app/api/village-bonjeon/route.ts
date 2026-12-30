import { NextResponse } from "next/server";
import ftcFile from "@/data/ftc-franchises.json";

export const runtime = "nodejs";

const ftc = ftcFile as { brands: Array<{ genrankId?: string }> };

export async function GET() {
  const ids = [...new Set(ftc.brands.map((brand) => brand.genrankId).filter((id): id is string => Boolean(id)))];
  return NextResponse.json({ ok: true, ids }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
