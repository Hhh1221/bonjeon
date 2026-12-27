import { closeRate, closedCount, thousandToWon, type FtcBrand } from "./ftc";
import { formatWon } from "./money";

export const DISCLAIMER =
  "GenRank.com 해당 주 측정 기록과 공정거래위원회 공개 숫자를 나란히 보여 주는 참고 정보이며, 창업을 대신 결정해 주거나 특정 브랜드를 밀어 주는 글이 아닙니다.";

export interface CompareInput {
  budgetManwon: number;
  marginPct: number;
  left: FtcBrand;
  right: FtcBrand;
}

export interface TradeInput {
  extraStartupManwon: number;
  rentManwon: number;
  laborManwon: number;
  costRatePct: number;
}

export interface DeliveryInput {
  enabled: boolean;
  salesSharePct: number;
  platformRatePct: number;
}

export interface BrandCalc {
  brand: FtcBrand;
  ftcStartupWon: number;
  startupWon: number;
  annualSalesWon: number;
  monthlySalesWon: number;
  monthlyProfitWon: number;
  paybackMonths: number | null;
  budgetDeltaWon: number;
  withinBudget: boolean;
  closed: number;
  closeRate: number | null;
  otherShare: number | null;
  customTrade: boolean;
  deliveryMode: boolean;
  deliverySharePct: number;
  platformRatePct: number;
}

export const PAYBACK_BLOCKED_LABEL = "월 고정비가 매출 이익을 넘어요 (본전 계산 불가)";
export const PAYBACK_BLOCKED_FEE_LABEL = "월 고정비·수수료가 매출 이익을 넘어요 (본전 계산 불가)";

export function hasTradeInput(trade?: TradeInput | null): boolean {
  if (!trade) return false;
  return trade.extraStartupManwon > 0 || trade.rentManwon > 0 || trade.laborManwon > 0;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function combinedPlatformRatePct(baeminSharePct: number, baeminRatePct: number, coupangSharePct: number, coupangRatePct: number): number {
  const baeminShare = clampPct(baeminSharePct);
  const coupangShare = clampPct(coupangSharePct);
  const totalShare = baeminShare + coupangShare;
  if (totalShare <= 0) return 0;
  return (baeminShare * clampPct(baeminRatePct) + coupangShare * clampPct(coupangRatePct)) / totalShare;
}

function paybackBlocked(calc: BrandCalc): boolean {
  return calc.monthlySalesWon > 0 && calc.monthlyProfitWon <= 0 && (calc.customTrade || calc.deliveryMode);
}

function paybackBlockedLabel(calc: BrandCalc): string {
  return calc.deliveryMode ? PAYBACK_BLOCKED_FEE_LABEL : PAYBACK_BLOCKED_LABEL;
}

export function calcBrand(
  brand: FtcBrand,
  budgetManwon: number,
  marginPct: number,
  trade?: TradeInput | null,
  delivery?: DeliveryInput | null,
): BrandCalc {
  const ftcStartupWon = thousandToWon(brand.startup.totalThousand);
  const customTrade = hasTradeInput(trade);
  const extraStartupWon = customTrade ? Math.max(0, trade!.extraStartupManwon) * 10_000 : 0;
  const startupWon = ftcStartupWon + extraStartupWon;
  const annualSalesWon = thousandToWon(brand.stores.avgSalesThousand);
  const monthlySalesWon = annualSalesWon / 12;
  const deliveryMode = Boolean(delivery?.enabled);
  const deliverySharePct = deliveryMode ? clampPct(delivery!.salesSharePct) : 0;
  const platformRatePct = deliveryMode ? clampPct(delivery!.platformRatePct) : 0;
  const baseProfitWon = customTrade
    ? monthlySalesWon * (1 - trade!.costRatePct / 100) - Math.max(0, trade!.rentManwon) * 10_000 - Math.max(0, trade!.laborManwon) * 10_000
    : monthlySalesWon * (marginPct / 100);
  const deliveryCutWon = monthlySalesWon * (deliverySharePct / 100) * (platformRatePct / 100);
  const monthlyProfitWon = baseProfitWon - deliveryCutWon;
  const paybackMonths = monthlyProfitWon > 0 && startupWon > 0 ? startupWon / monthlyProfitWon : null;
  const budgetWon = budgetManwon * 10_000;
  return {
    brand,
    ftcStartupWon,
    startupWon,
    annualSalesWon,
    monthlySalesWon,
    monthlyProfitWon,
    paybackMonths,
    budgetDeltaWon: startupWon - budgetWon,
    withinBudget: startupWon <= budgetWon,
    closed: closedCount(brand),
    closeRate: closeRate(brand),
    otherShare: brand.startup.totalThousand > 0 ? (brand.startup.otherFeeThousand / brand.startup.totalThousand) * 100 : null,
    customTrade,
    deliveryMode,
    deliverySharePct,
    platformRatePct,
  };
}

export const BUDGET_MIN_MANWON = 3000;
export const BUDGET_STEP_MANWON = 1000;
export const BUDGET_QUICK_MANWON = [5000, 10000, 20000, 50000];

export function budgetMaxManwon(brands: FtcBrand[]): number {
  const highestStartupManwon = Math.max(0, ...brands.map((brand) => Math.ceil(thousandToWon(brand.startup.totalThousand) / 10_000)));
  const roundedEok = Math.ceil(highestStartupManwon / 10_000) * 10_000;
  return Math.max(100_000, roundedEok);
}

export function clampBudgetManwon(value: number, maxManwon: number): number {
  const stepped = Math.round(value / BUDGET_STEP_MANWON) * BUDGET_STEP_MANWON;
  return Math.min(maxManwon, Math.max(BUDGET_MIN_MANWON, stepped || BUDGET_MIN_MANWON));
}

export function budgetLabel(calc: BrandCalc): string {
  if (calc.withinBudget) return "예산 내 가능";
  return `추가 자금 ${formatWon(calc.budgetDeltaWon)} 필요`;
}

export function budgetBadge(calc: BrandCalc): string {
  if (calc.withinBudget) return "예산 내";
  return `추가 자금 ${formatWon(calc.budgetDeltaWon)} 필요`;
}

export function pickBudgetAlternative(openBrands: BrandCalc[], keepId: string, currentId: string): FtcBrand | null {
  return (
    openBrands.find((item) => item.brand.genrankId !== keepId && item.brand.genrankId !== currentId)?.brand ||
    openBrands.find((item) => item.brand.genrankId !== keepId)?.brand ||
    null
  );
}

export function monthsLabel(calc: BrandCalc): string {
  if (paybackBlocked(calc)) return "계산 불가";
  if (calc.paybackMonths == null) return "기록 없음";
  return `${Math.round(calc.paybackMonths)}개월`;
}

export function paybackHuman(calc: BrandCalc): string {
  if (paybackBlocked(calc)) return paybackBlockedLabel(calc);
  if (calc.paybackMonths == null) return "기록 없음";
  const months = Math.round(calc.paybackMonths);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years <= 0) return `약 ${months}개월`;
  if (rest === 0) return `약 ${months}개월 (${years}년)`;
  return `약 ${months}개월 (${years}년 ${rest}개월)`;
}

export function closePlain(calc: BrandCalc): string {
  if (calc.closeRate == null) return `${calc.closed}곳`;
  return `${calc.closed}곳 · 100곳 중 ${calc.closeRate.toFixed(1)}곳`;
}

export function monthlySalesLabel(calc: BrandCalc): string {
  return formatWon(calc.monthlySalesWon);
}

export function aiOftenLabel(rank: number): string {
  return `AI가 이 업종에서 ${rank}번째로 자주 부른 곳`;
}

export function marginKeepLine(marginPct: number): string {
  return `100만 원 팔면 ${marginPct}만 원 남는다고 계산했을 때`;
}

export function deliveryMarginKeepLine(marginPct: number): string {
  return `100만 원 팔면 배달 수수료를 빼기 전 ${marginPct}만 원이 남는다고 계산했을 때`;
}

export function costKeepLine(costRatePct: number): string {
  return `100만 원 팔면 재료·기타 원가 ${costRatePct}%를 뺀 ${100 - costRatePct}만 원에서 월세·인건비를 더 뺍니다`;
}

function hasBatchimName(name: string): boolean {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

function subject(name: string): string {
  return `${name}${hasBatchimName(name) ? "이" : "가"}`;
}

function objectName(name: string): string {
  return `${name}${hasBatchimName(name) ? "을" : "를"}`;
}

export function verdictHeadline(left: BrandCalc, right: BrandCalc): string {
  if (left.paybackMonths != null && right.paybackMonths != null) {
    const leftMonths = Math.round(left.paybackMonths);
    const rightMonths = Math.round(right.paybackMonths);
    if (leftMonths !== rightMonths) {
      const faster = leftMonths < rightMonths ? left : right;
      return `${subject(faster.brand.genrankName)} ${Math.abs(leftMonths - rightMonths)}개월 더 빨리 본전`;
    }
  }
  if (left.startupWon !== right.startupWon) {
    const cheaper = left.startupWon < right.startupWon ? left : right;
    return `${subject(cheaper.brand.genrankName)} 가게 여는 기본 돈이 더 적음`;
  }
  return `${left.brand.genrankName}와 ${right.brand.genrankName} 본전 뽑는 시간이 같음`;
}

export function verdictSupport(left: BrandCalc, right: BrandCalc): string {
  const rankBetter = left.brand.genrankRank < right.brand.genrankRank ? left : right;
  const salesBetter = left.annualSalesWon >= right.annualSalesWon ? left : right;
  const salesGap = Math.abs(left.annualSalesWon - right.annualSalesWon);
  if (rankBetter.brand.genrankId !== salesBetter.brand.genrankId && salesGap > 0) {
    return `AI는 ${subject(rankBetter.brand.genrankName)} ${rankBetter.brand.genrankRank}번째로 자주 부르지만, 1년 평균 매출은 ${subject(salesBetter.brand.genrankName)} ${formatWon(salesGap)} 더 많아요`;
  }
  if (left.closeRate != null && right.closeRate != null && left.closeRate !== right.closeRate) {
    const safer = left.closeRate < right.closeRate ? left : right;
    return `AI는 ${objectName(rankBetter.brand.genrankName)} ${rankBetter.brand.genrankRank}번째로 자주 부르고, 작년에 문 닫은 가게는 ${subject(safer.brand.genrankName)} 100곳 중 ${safer.closeRate!.toFixed(1)}곳으로 더 적어요`;
  }
  return `${left.brand.year}년 가게 여는 기본 돈은 ${left.brand.genrankName} ${formatWon(left.startupWon)}, ${right.brand.genrankName} ${formatWon(right.startupWon)}`;
}

export function budgetOpenBrands(
  brands: FtcBrand[],
  budgetManwon: number,
  marginPct: number,
  trade?: TradeInput | null,
  delivery?: DeliveryInput | null,
): BrandCalc[] {
  return brands
    .map((brand) => calcBrand(brand, budgetManwon, marginPct, trade, delivery))
    .filter((calc) => calc.withinBudget && calc.paybackMonths != null)
    .sort((a, b) => (a.paybackMonths || 0) - (b.paybackMonths || 0));
}

export function paybackLabel(calc: BrandCalc): string {
  if (paybackBlocked(calc)) return paybackBlockedLabel(calc);
  if (calc.paybackMonths == null) return "판 돈 기록이 없어 본전 시간을 계산하지 않았습니다";
  return paybackHuman(calc);
}

function deliveryCutTerm(sharePct: number, ratePct: number): string {
  return `한 달 평균 파는 돈 × 배달 비중 ${sharePct}% × 플랫폼 차감률 ${ratePct}%`;
}

export function formulaLine(marginPct: number, delivery?: DeliveryInput | null): string {
  if (delivery?.enabled) {
    return `본전 뽑는 시간 = 가게 여는 기본 돈 ÷ (한 달 평균 파는 돈 × ${marginPct}% - ${deliveryCutTerm(clampPct(delivery.salesSharePct), clampPct(delivery.platformRatePct))})`;
  }
  return `본전 뽑는 시간 = 가게 여는 기본 돈 ÷ (한 달 평균 파는 돈 × ${marginPct}%)`;
}

export function formulaLineTrade(costRatePct: number, delivery?: DeliveryInput | null): string {
  if (delivery?.enabled) {
    return `본전 뽑는 시간 = 총 초기 비용 ÷ (한 달 평균 파는 돈 × (1 - 원가율 ${costRatePct}%) - 월세·관리비 - 월 인건비 - ${deliveryCutTerm(clampPct(delivery.salesSharePct), clampPct(delivery.platformRatePct))})`;
  }
  return `본전 뽑는 시간 = 총 초기 비용 ÷ (한 달 평균 파는 돈 × (1 - 원가율 ${costRatePct}%) - 월세·관리비 - 월 인건비)`;
}

export function discoveryLines(left: BrandCalc, right: BrandCalc): string[] {
  const lines: string[] = [];
  const rankBetter = left.brand.genrankRank < right.brand.genrankRank ? left : right;
  const rankWorse = rankBetter === left ? right : left;
  if (left.closeRate != null && right.closeRate != null && left.closeRate !== right.closeRate) {
    const safer = left.closeRate < right.closeRate ? left : right;
    const riskier = safer === left ? right : left;
    lines.push(
      `AI는 ${objectName(rankBetter.brand.genrankName)} ${rankBetter.brand.genrankRank}번째로, ${objectName(rankWorse.brand.genrankName)} ${rankWorse.brand.genrankRank}번째로 자주 부릅니다. 작년에 문 닫은 가게는 ${safer.brand.genrankName} ${closePlain(safer)}, ${riskier.brand.genrankName} ${closePlain(riskier)}입니다.`,
    );
  }
  if (left.startupWon !== right.startupWon) {
    const cheaper = left.startupWon < right.startupWon ? left : right;
    const dearer = cheaper === left ? right : left;
    lines.push(
      `가게 여는 기본 돈은 ${cheaper.brand.genrankName} ${formatWon(cheaper.startupWon)}, ${dearer.brand.genrankName} ${formatWon(dearer.startupWon)}입니다.`,
    );
  }
  return lines.slice(0, 2);
}

function hasBatchim(name: string): boolean {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

function topic(name: string): string {
  return `${name}${hasBatchim(name) ? "은" : "는"}`;
}

export function factcheckQuestions(left: BrandCalc, right: BrandCalc, citation: string): string[] {
  const closedMore = left.closed >= right.closed ? left : right;
  const leftMonths = left.paybackMonths != null ? Math.round(left.paybackMonths) : null;
  const rightMonths = right.paybackMonths != null ? Math.round(right.paybackMonths) : null;
  const slower =
    leftMonths != null && rightMonths != null ? (leftMonths >= rightMonths ? left : right) : left.startupWon >= right.startupWon ? left : right;
  const faster = slower === left ? right : left;
  const monthGap = leftMonths != null && rightMonths != null ? Math.abs(leftMonths - rightMonths) : 0;
  const costGap = formatWon(Math.abs(left.startupWon - right.startupWon));
  const aiBetter = left.brand.genrankRank <= right.brand.genrankRank ? left : right;
  const slowerName = slower.brand.genrankName;
  const fasterName = faster.brand.genrankName;
  const paybackQuestion =
    monthGap > 0
      ? `${topic(slowerName)} ${fasterName}보다 본전 뽑는 데 약 ${monthGap}개월 더 걸리고 초기 비용도 ${costGap} 차이가 나던데, 본사 물류비나 마진율이 그 차이를 메울 만큼 유리한가요?`
      : `${slowerName}와 ${fasterName}는 본전 뽑는 시간은 비슷한데 초기 비용이 ${costGap} 차이가 나던데, 본사 물류비나 마진율이 그 차이를 메울 만큼 유리한가요?`;

  return [
    `${left.brand.genrankName} 공정위에 신고된 기본 창업비(${formatWon(left.ftcStartupWon)})에는 가게 보증금·권리금·별도 인테리어가 빠져 있던데, 실제로 간판 달고 문 열 때까지 총 얼마가 더 드나요?`,
    left.deliveryMode
      ? `${left.brand.genrankName} 한 달 평균 매출은 ${formatWon(left.monthlySalesWon)}이라고 나오는데, 아주 잘되는 상위 10% 매장 빼고 '딱 중간 정도 하는 가게'는 월세·재료비, 배달 비중 ${left.deliverySharePct}% 기준 배민·쿠팡이츠 수수료·배달비·포장재를 다 떼고 사장님 손에 실제로 얼마 남나요?`
      : `${left.brand.genrankName} 한 달 평균 매출은 ${formatWon(left.monthlySalesWon)}이라고 나오는데, 아주 잘되는 상위 10% 매장 빼고 '딱 중간 정도 하는 가게'는 월세·재료비 다 떼고 사장님 손에 실제로 얼마 남나요?`,
    `작년에만 매장 ${closedMore.closed}곳이 문을 닫았는데(${closedMore.brand.genrankName}), 장사가 안돼서 접은 곳과 기간 만료가 각각 몇 곳인가요? 제가 열려는 동네 근처에서 문 닫은 매장은 없나요?`,
    paybackQuestion,
    `AI 답변에서는 ${subject(aiBetter.brand.genrankName)} ${aiBetter.brand.genrankRank}위로 자주 언급되던데(주로 ${citation} 글 참고), 오픈 초반 홍보가 빠진 6개월 뒤에도 단골로 매출이 유지되는 구조인가요?`,
  ];
}

export function shareText(input: {
  left: string;
  right: string;
  budgetManwon: number;
  url: string;
}): string {
  return [
    `창업 본전 비교`,
    `${input.left} vs ${input.right}`,
    `예산 ${formatBudgetManwon(input.budgetManwon)}`,
    `GenRank.com이 자주 부른 기록과 공정거래위원회 공개 숫자를 나란히 봤습니다.`,
    input.url,
  ].join("\n");
}

function formatBudgetManwon(manwon: number): string {
  return formatWon(manwon * 10_000);
}
