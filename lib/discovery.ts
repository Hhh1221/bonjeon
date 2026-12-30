import type { BonjeonBrand } from "@/lib/bonjeonCalc";
import { paybackMonths } from "@/lib/bonjeonCalc";

const HOME_MARGIN = 0.15;
/** 반올림 차이로 생기는 1개월은 역전으로 보지 않는다. */
const MIN_MONTH_GAP = 2;

export interface PaybackReversal {
  higherAi: BonjeonBrand;
  fasterPayback: BonjeonBrand;
  monthGap: number;
}

function rankedRows(brands: BonjeonBrand[], margin: number) {
  return brands
    .map((brand) => ({ brand, months: paybackMonths(brand.startupThousand, brand.avgSalesThousand, margin) }))
    .filter((row): row is { brand: BonjeonBrand; months: number } => row.months != null && Number.isFinite(row.months))
    .sort((a, b) => a.brand.rank - b.brand.rank || a.brand.name.localeCompare(b.brand.name, "ko"));
}

/** AI 순위는 앞서지만 본전은 더 늦은 브랜드를 찾는다. 상대는 순위가 가장 가까운 곳으로 고른다. */
export function findPaybackReversal(brands: BonjeonBrand[], margin = HOME_MARGIN): PaybackReversal | null {
  const rows = rankedRows(brands, margin);
  for (const [index, higher] of rows.entries()) {
    for (const faster of rows.slice(index + 1)) {
      const monthGap = Math.round(higher.months) - Math.round(faster.months);
      if (faster.brand.rank > higher.brand.rank && monthGap >= MIN_MONTH_GAP) {
        return { higherAi: higher.brand, fasterPayback: faster.brand, monthGap };
      }
    }
  }
  return null;
}

function plainName(name: string) {
  return name.replace(/\s*\([^)]*\)/g, "").trim() || name;
}

function withTopic(name: string) {
  const code = name.charCodeAt(name.length - 1);
  return `${name}${code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0 ? "은" : "는"}`;
}

function times(ratio: number) {
  return ratio >= 3 ? `${Math.round(ratio)}배` : `${Number(ratio.toFixed(1))}배`;
}

/** 공정위 공시의 폐점 수와 명의변경(양도양수) 수를 견준 앞 절. */
function transferClause({ closed, nameChanged: moved }: BonjeonBrand) {
  if (!closed && !moved) return "작년에 닫거나 남에게 넘긴 곳이 없고";
  if (!closed) return `작년에 닫은 곳 없이 남에게 넘긴 곳만 ${moved}곳이고`;
  if (!moved) return `작년에 닫은 곳이 ${closed}곳, 남에게 넘긴 곳은 없고`;
  if (moved / closed >= 1.2) return `닫은 곳(${closed}곳)보다 남에게 넘긴 곳(${moved}곳)이 약 ${times(moved / closed)} 많고`;
  if (closed / moved >= 1.2) return `남에게 넘긴 곳(${moved}곳)보다 닫은 곳(${closed}곳)이 약 ${times(closed / moved)} 많고`;
  return `닫은 곳(${closed}곳)과 남에게 넘긴 곳(${moved}곳)이 비슷하고`;
}

/** 현재 AI 순위와 공정위 공시로 계산한 한 문장. 역전이 없으면 AI 순위가 가장 앞선 곳의 본전 기간을 적는다. */
export function discoverySentence(brands: BonjeonBrand[], margin = HOME_MARGIN): string | null {
  const found = findPaybackReversal(brands, margin);
  const lead = found ? found.higherAi : rankedRows(brands, margin)[0]?.brand;
  if (!lead) return null;
  const head = `AI ${lead.rank}위 ${withTopic(plainName(lead.name))} ${transferClause(lead)}`;
  if (found) {
    const { fasterPayback: faster, monthGap } = found;
    return `${head}, 본전은 ${faster.rank}위 ${plainName(faster.name)}보다 약 ${monthGap}개월 더 걸립니다.`;
  }
  const months = Math.round(paybackMonths(lead.startupThousand, lead.avgSalesThousand, margin) || 0);
  return `${head}, 본전은 약 ${months}개월 걸립니다.`;
}
