import { NextResponse } from "next/server";
import { MACHINE_CATEGORIES } from "@/lib/categories";
import { loadCatalog } from "@/lib/machine";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET() {
  const catalog = await loadCatalog();
  const categories = catalog.length
    ? catalog.map((item) => ({ key: item.key, name: item.name }))
    : MACHINE_CATEGORIES.map((item) => ({ key: item.key, name: item.name }));
  return NextResponse.json(
    { ok: true, categories },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
