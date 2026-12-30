import type { BonjeonBrand } from "@/lib/bonjeonCalc";
import { paybackMonths } from "@/lib/bonjeonCalc";

const HOME_MARGIN = 0.15;

export interface PaybackReversal {
  higherAi: BonjeonBrand;
  fasterPayback: BonjeonBrand;
  monthGap: number;
}

export function findPaybackReversal(brands: BonjeonBrand[], margin = HOME_MARGIN): PaybackReversal | null {
  const rows = brands
    .map((brand) => ({
      brand,
      months: paybackMonths(brand.startupThousand, brand.avgSalesThousand, margin),
    }))
    .filter((row): row is { brand: BonjeonBrand; months: number } => row.months != null && Number.isFinite(row.months));
  if (rows.length < 2) return null;

  const ranked = [...rows].sort((a, b) => a.brand.rank - b.brand.rank || a.brand.name.localeCompare(b.brand.name, "ko"));
  const lead = ranked[0];
  let best: PaybackReversal | null = null;

  const consider = (higherAi: (typeof rows)[number], fasterPayback: (typeof rows)[number]) => {
    if (fasterPayback.brand.rank <= higherAi.brand.rank) return;
    const monthGap = Math.round(higherAi.months) - Math.round(fasterPayback.months);
    if (monthGap <= 0) return;
    if (
      !best ||
      higherAi.brand.rank < best.higherAi.rank ||
      (higherAi.brand.rank === best.higherAi.rank && monthGap > best.monthGap)
    ) {
      best = { higherAi: higherAi.brand, fasterPayback: fasterPayback.brand, monthGap };
    }
  };

  for (const row of ranked) consider(lead, row);
  if (best) return best;

  for (const higherAi of ranked) {
    for (const fasterPayback of ranked) consider(higherAi, fasterPayback);
  }
  return best;
}

function subjectParticle(name: string) {
  const code = name.charCodeAt(name.length - 1);
  return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0 ? "이" : "가";
}

export function paybackReversalSentence(brands: BonjeonBrand[], margin = HOME_MARGIN): string | null {
  const found = findPaybackReversal(brands, margin);
  if (!found) return null;
  return `AI ${found.higherAi.rank}위 ${found.higherAi.name}보다 ${found.fasterPayback.rank}위 ${found.fasterPayback.name}${subjectParticle(found.fasterPayback.name)} 본전이 약 ${found.monthGap}개월 빠릅니다.`;
}
