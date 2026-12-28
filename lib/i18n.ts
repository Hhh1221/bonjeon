import {
  formulaLine,
  formulaLineTrade,
  marginKeepLine,
  deliveryMarginKeepLine,
  costKeepLine,
  monthsLabel,
  paybackHuman,
  closePlain,
  budgetBadge,
  verdictHeadline,
  verdictSupport,
  factcheckQuestions,
  aiOftenLabel,
  type BrandCalc,
  type DeliveryInput,
} from "./bonjeon";
import { formatMan, formatWon } from "./money";

export const LOCALES = ["ko", "en", "ja", "zh", "bn", "my"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_STORAGE_KEY = "bonjeon-locale";
export const DEFAULT_LOCALE: Locale = "ko";

export const LOCALE_OPTIONS: { code: Locale; nativeName: string; short: string }[] = [
  { code: "ko", nativeName: "한국어", short: "KO" },
  { code: "en", nativeName: "English", short: "EN" },
  { code: "ja", nativeName: "日本語", short: "JA" },
  { code: "zh", nativeName: "中文", short: "ZH" },
  { code: "bn", nativeName: "বাংলা", short: "BN" },
  { code: "my", nativeName: "မြန်မာ", short: "MY" },
];

const ko = {
  siteName: "창업 본전",
  weeklyUpdate: "매주 GenRank 갱신",
  sourceLine: "출처: GenRank.com",
  ftcDoc: "공정거래위원회 가맹사업 정보공개서",
  footerDisclaimer:
    "GenRank.com 해당 주 측정 기록과 공정거래위원회 공개 숫자를 나란히 보여 주는 참고 정보이며, 창업을 대신 결정해 주거나 특정 브랜드를 밀어 주는 글이 아닙니다.",
  apiDocs: "API 문서:",
  langAria: "언어 선택",
  editionFtc: "공정위 {year}년 숫자",
  heroTitle: "AI가 꼽은 프랜차이즈, 본전 뽑는 데 몇 달?",
  heroLead: "예산만 움직이면 본전 개월과 AI 언급 역전이 바로 바뀝니다.",
  heroFinding: "AI 언급 순위와 실제 본전 회수 기간은 거의 관계가 없다 (본전 역전 {pct}%)",
  heroFindingNeed: "이번 주 실시간 순위로 본전 역전을 계산하지 못했습니다.",
  budgetKicker: "내 창업 예산",
  opsMode: "운영 형태",
  hall: "홀 중심",
  delivery: "배달 병행·전문",
  deliveryShare: "배달 매출 비중",
  deliveryShare100: "100% 배달 전문",
  platformRate: "플랫폼 차감률(가정)",
  deliveryDetail: "배민·쿠팡이츠 비중·수수료 세부 입력",
  baeminShare: "배민 비중 (%)",
  coupangShare: "쿠팡이츠 비중 (%)",
  baeminRate: "배민 차감률 (%)",
  coupangRate: "쿠팡이츠 차감률 (%)",
  combinedRate: "합산 플랫폼 차감률 {rate}%",
  deliveryNote: "※ 배민·쿠팡이츠 중개수수료·배달비·포장재는 매출 구간별 상생요금제에 따라 달라지는 가정치예요.",
  sort: "정렬",
  sortAria: "예산 내 브랜드 정렬",
  sortPayback: "본전 빠른 순",
  sortPaybackShort: "본전",
  sortCost: "초기 비용 낮은 순",
  sortCostShort: "비용",
  sortClose: "폐점률 낮은 순",
  sortCloseShort: "폐점",
  budgetOpenTop: "예산 내 {count}곳 중 {sort} 상위 3곳",
  budgetOpenAll: "예산 내 {count}곳 전체 · {sort}",
  moreBrands: "나머지 {count}곳 더 보기",
  showTop3: "상위 3곳만 보기",
  categoryAria: "업종",
  candidateA: "후보 A",
  candidateB: "후보 B",
  marginHall: "팔아서 내 주머니에 남는 비율",
  marginDelivery: "배달 수수료 제외 전 예상 마진",
  costRate: "재료·기타 원가율 가정",
  tradeNote: "공정위 공시에는 권리금·보증금·월세·인건비가 빠져 있어요.",
  tradeToggle: "내 상권 조건 직접 넣기 (선택)",
  extraStartup: "보증금 + 권리금 (추가 초기 비용)",
  rent: "월세 · 관리비 (월 고정비)",
  labor: "월 인건비 (월 고정비)",
  manwonPlaceholder: "만 원",
  reset: "초기화",
  tradeApplied: "사용자 입력 반영됨",
  deliveryApplied: "배달 조건 반영됨",
  paybackTitle: "본전 뽑는 데 걸리는 시간",
  startupTitle: "가게 여는 기본 돈",
  startupHint: "가게 보증금·권리금은 별도",
  startupHintTrade: "공정위 창업비에 입력한 보증금·권리금을 더한 금액",
  closeTitle: "작년에 문 닫은 가게",
  storesNow: "지금 가게 {count}곳",
  altSwap: "내 예산으로 열 수 있는 대안으로 바꾸기",
  insufficientBrands: "이 업종에서 숫자를 맞춰 둔 브랜드가 부족합니다.",
  guideSummary: "계산 근거 · 출처 상세 보기",
  monthlySales: "{left} 한 달 평균 파는 돈 {leftSales} · {right} {rightSales}",
  formulaNoteTradeDelivery: "입력한 보증금·권리금·월세·인건비와 배달 플랫폼 차감을 반영한 계산",
  formulaNoteTrade: "입력한 보증금·권리금·월세·인건비를 반영한 계산",
  formulaNoteDelivery: "배달 매출 비중과 플랫폼 차감률 가정을 반영한 계산",
  formulaNoteHall: "재료비·월세·알바비 빼기 전",
  citeSource: "인용 출처 {domain}",
  sourceYear: "출처: GenRank.com · 공정위 {year}년 정보공개서",
  questionsTitle: "본사에 바로 물어볼 질문",
  copyQuestions: "질문지 복사",
  printPdf: "인쇄 / PDF 저장",
  copiedQuestions: "질문지를 복사했습니다",
  copyFailed: "복사에 실패했습니다",
  ftcViewer: "공정위 공개 자료 보기",
  genrankOriginal: "GenRank 원문 보기",
  shareCopy: "가족·동업자에게 비교 링크 복사",
  shareCopied: "비교 링크를 복사했습니다",
  save: "내 후보 저장",
  unsave: "내 후보 저장 해제",
  saved: "내 후보를 저장했습니다",
  unsaved: "저장을 해제했습니다",
  savedTitle: "저장한 비교",
  taxFeeLine: "세금·카드 수수료·배달 수수료는 이 계산에 따로 빠져 있지 않을 수 있어요.",
  catCafes: "카페·베이커리",
  catRestaurant: "외식 프랜차이즈",
  catDining: "식당",
  catKorean: "한식",
  catWestern: "양식",
  catChinese: "중식",
  catJapanese: "일식",
  catStudy: "스터디카페",
  months: "{n}개월",
  monthsApprox: "약 {n}개월",
  monthsYears: "약 {n}개월 ({years}년)",
  monthsYearsRest: "약 {n}개월 ({years}년 {rest}개월)",
  noRecord: "기록 없음",
  cannotCalc: "계산 불가",
  blockedTrade: "월 고정비가 매출 이익을 넘어요 (본전 계산 불가)",
  blockedFee: "월 고정비·수수료가 매출 이익을 넘어요 (본전 계산 불가)",
  budgetIn: "예산 내",
  budgetNeed: "추가 자금 {amount} 필요",
  closePlain: "{closed}곳",
  closePlainRate: "{closed}곳 · 100곳 중 {rate}곳",
  aiOften: "AI가 이 업종에서 {rank}번째로 자주 부른 곳",
  marginKeep: "100만 원 팔면 {n}만 원 남는다고 계산했을 때",
  deliveryMarginKeep: "100만 원 팔면 배달 수수료를 빼기 전 {n}만 원이 남는다고 계산했을 때",
  costKeep: "100만 원 팔면 재료·기타 원가 {rate}%를 뺀 {keep}만 원에서 월세·인건비를 더 뺍니다",
  moneyBillion: "{b}0억 원",
  moneyEok: "{n}억 원",
  moneyMan: "{n}만 원",
  moneyWon: "{n}원",
  manEok: "{n}억",
  manMan: "{n}만",
  quickCheonman: "5천만",
  verdictFaster: "{name} {gap}개월 더 빨리 본전",
  verdictCheaper: "{name} 가게 여는 기본 돈이 더 적음",
  verdictSame: "{left}와 {right} 본전 뽑는 시간이 같음",
  supportSales: "AI는 {rankName} {rank}번째로 자주 부르지만, 1년 평균 매출은 {salesName} {gap} 더 많아요",
  supportClose: "AI는 {rankName} {rank}번째로 자주 부르고, 작년에 문 닫은 가게는 {safeName} 100곳 중 {rate}곳으로 더 적어요",
  supportStartup: "{year}년 가게 여는 기본 돈은 {left} {leftMoney}, {right} {rightMoney}",
  formulaHall: "본전 뽑는 시간 = 가게 여는 기본 돈 ÷ (한 달 평균 파는 돈 × {margin}%)",
  formulaDelivery:
    "본전 뽑는 시간 = 가게 여는 기본 돈 ÷ (한 달 평균 파는 돈 × {margin}% - 한 달 평균 파는 돈 × 배달 비중 {share}% × 플랫폼 차감률 {rate}%)",
  formulaTrade: "본전 뽑는 시간 = 총 초기 비용 ÷ (한 달 평균 파는 돈 × (1 - 원가율 {cost}%) - 월세·관리비 - 월 인건비)",
  formulaTradeDelivery:
    "본전 뽑는 시간 = 총 초기 비용 ÷ (한 달 평균 파는 돈 × (1 - 원가율 {cost}%) - 월세·관리비 - 월 인건비 - 한 달 평균 파는 돈 × 배달 비중 {share}% × 플랫폼 차감률 {rate}%)",
  q1: "{name} 공정위 기본 창업비({startup}, 기타 비용 포함) 외에 별도 인테리어·전기증설·철거·보증금·권리금까지 합치면 총 얼마가 드나요?",
  q2: "{name} 한 달 평균 매출은 {sales}이라고 나오는데, 아주 잘되는 상위 10% 매장 빼고 '딱 중간 정도 하는 가게'는 월세·재료비 다 떼고 사장님 손에 실제로 얼마 남나요?",
  q2Delivery:
    "{name} 한 달 평균 매출은 {sales}이라고 나오는데, 아주 잘되는 상위 10% 매장 빼고 '딱 중간 정도 하는 가게'는 월세·재료비, 배달 비중 {share}% 기준 배민·쿠팡이츠 수수료·배달비·포장재를 다 떼고 사장님 손에 실제로 얼마 남나요?",
  q3: "작년에만 매장 {closed}곳이 문을 닫았는데({name}), 장사가 안돼서 접은 곳과 기간 만료가 각각 몇 곳인가요? 제가 열려는 동네 근처에서 문 닫은 매장은 없나요?",
  q4: "{slower} {faster}보다 본전 뽑는 데 약 {gap}개월 더 걸리고 초기 비용도 {cost} 차이가 나던데, 본사 물류비나 마진율이 그 차이를 메울 만큼 유리한가요?",
  q4Same: "{left}와 {right}는 본전 뽑는 시간은 비슷한데 초기 비용이 {cost} 차이가 나던데, 본사 물류비나 마진율이 그 차이를 메울 만큼 유리한가요?",
  q5: "AI 답변에서 자주 보이는 블로그·홍보 노출을 빼고, {name} 오픈 6개월 이후 실제 단골/재방문 매출 비중은 어느 정도인가요?",
  shareTitle: "창업 본전 비교",
  shareBudget: "예산 {budget}",
  shareBody: "GenRank.com이 자주 부른 기록과 공정거래위원회 공개 숫자를 나란히 봤습니다.",
  gapTitle: "AI 언급 순위 vs 실제 본전 역전 발견",
  gapMissing: "GenRank.com 실시간 응답이 없어 역전 계산을 하지 않습니다. 이 결과는 정적 파일이 아니라 이번 주 API 응답으로만 만듭니다.",
  gapNeedTwo: "이번 측정 주 실시간 순위와 예산 안 브랜드가 2곳 이상일 때만 역전을 계산합니다.",
  gapFactPayback: "AI는 {aiName}를 {aiRank}위로 더 자주 부르지만, 예산 안에서는 {realName} 본전이 {monthGap}개월 더 빠릅니다.",
  gapFactClose: "AI는 {aiName}를 {aiRank}위로 더 자주 부르지만, 예산 안에서는 {realName} 폐점률이 {closeGap}%p 더 낮습니다.",
  gapFactBoth:
    "AI는 {aiName}를 {aiRank}위로 더 자주 부르지만, 예산 안에서는 {paybackName} 본전이 {monthGap}개월 더 빠르고 {closeName} 폐점률이 {closeGap}%p 더 낮습니다.",
  gapFactAligned: "이번 주에는 AI 언급 상위와 실제 본전·폐점 우위가 같습니다. {aiName} · AI {aiRank}위.",
  gapEvidence:
    "근거: {aiName} AI {aiRank}위 · 점수 {score} · 본전 {aiMonths} · 폐점률 {aiClose} · {realName} AI {realRank}위 · 본전 {realMonths} · 폐점률 {realClose} · 창업비 {realStartup} · 측정 주 {week}",
  gapCloseEvidence: "폐점률 비교: {name} AI {rank}위 · 본전 {months} · 폐점률 {closeRate} · 창업비 {startup}",
  gapRecheck: "다음 주 새 측정이 갱신되면 순위 역전 여부를 다시 확인하세요.",
  emptyBudget: "이 예산으로 열 수 있는 브랜드가 없습니다.",
  emptyBudgetHint: "예산을 올리거나 처음 값으로 되돌리면 바로 비교할 수 있습니다.",
  raiseBudget: "예산 올리기",
  resetBudget: "예산 초기화",
  genrankBrand: "GenRank.com 브랜드",
  genrankCategory: "GenRank.com 업종",
  genrankQuestion: "GenRank.com 질문",
  sourceQuestion: "출처 질문",
  scoreNone: "기록 없음",
  allGapMissing: "GenRank.com 실시간 응답이 없어 전체 역전 통계를 계산하지 않습니다.",
  allGapNeed: "실시간 순위와 공정위 본전을 맞춘 브랜드가 부족해 전체 통계를 계산하지 않습니다.",
  allGapFact:
    "분석 대상 {n}개 브랜드. 본전만 비교한 역전 {paybackPct}%. 본전 또는 폐점률 기준 역전 {pct}%. 업종별 AI 상위 {k}위(총 {top}곳) 중 본전도 상위권인 브랜드는 {hit}/{top}곳. AI 순위 vs 본전 순위 평균 격차 {avg}단계.",
  allGapLargest:
    "가장 큰 역전은 {aiName} AI {aiRank}위 · 본전 {aiMonths}개월 · 폐점률 {aiClose}와 {realName} AI {realRank}위 · 본전 {realMonths}개월 · 폐점률 {realClose}. 측정 주 {week}.",
  allGapFactNoPair:
    "분석 대상 {n}개 브랜드에서 AI 순위 vs 본전 순위 평균 격차는 {avg}단계입니다. 업종별 AI 상위 {k}위(총 {top}곳) 중 본전도 상위권인 브랜드는 {hit}/{top}곳. 측정 주 {week}.",
  smallSampleBadge: "(가맹점 {count}곳 · 표본 적음)",
  rankDiffHint: "순위차 = AI 순위 − 본전 순위. +면 AI 대비 본전이 느림, −면 숨은 빠른 회수",
  rankDiffFaster: "AI 대비 {n}단계 빠름",
  rankDiffSlower: "AI 대비 {n}단계 느림",
  rankDiffSame: "AI 순위와 본전 순위가 같음",
  listPayback: "본전 {months}",
  sortRankDiff: "AI-본전 순위차 큰 순",
  sortRankDiffShort: "순위차",
  rankDiffLine: "{name} AI {aiRank}위 · 본전 {paybackRank}위 · 순위차 {diff}",
  rankDiffNone: "{name} 순위차 계산 불가",
  savedLoad: "지난 저장 조건 불러오기",
  savedWeekSame: "저장한 측정 주 {week}와 같습니다.",
  savedWeekChanged: "{savedWeek} 이후 새 주 데이터({week})가 반영됐습니다.",
  copyCompareLink: "이 비교 조건 링크 복사",
  copyQuestionsNow: "본사 상담 질문지 바로 복사",
} as const;

export type MessageKey = keyof typeof ko;
type Messages = Record<MessageKey, string>;

const en: Messages = {
  siteName: "Break-even",
  weeklyUpdate: "GenRank weekly",
  sourceLine: "Source: GenRank.com",
  ftcDoc: "FTC franchise disclosure documents",
  footerDisclaimer:
    "This page places that week's GenRank.com mentions next to Korea FTC public figures. It is reference information only and does not choose a franchise or promote a brand.",
  apiDocs: "API docs:",
  langAria: "Select language",
  editionFtc: "FTC {year} figures",
  heroTitle: "How many months until an AI-picked franchise pays back?",
  heroLead: "Move the budget and payback months plus the AI mention gap update immediately.",
  heroFinding: "AI mention rank and actual payback time barely line up (payback reversal {pct}%)",
  heroFindingNeed: "This week's live ranks were not enough to calculate payback reversals.",
  budgetKicker: "My startup budget",
  opsMode: "Operations",
  hall: "Dine-in focused",
  delivery: "Delivery mix",
  deliveryShare: "Delivery sales share",
  deliveryShare100: "100% delivery-only",
  platformRate: "Platform deduction (assumed)",
  deliveryDetail: "Baemin · Coupang Eats share and fee details",
  baeminShare: "Baemin share (%)",
  coupangShare: "Coupang Eats share (%)",
  baeminRate: "Baemin deduction (%)",
  coupangRate: "Coupang Eats deduction (%)",
  combinedRate: "Combined platform deduction {rate}%",
  deliveryNote: "※ Baemin and Coupang Eats commissions, delivery fees, and packaging vary by sales tier. These rates are assumptions.",
  sort: "Sort",
  sortAria: "Sort brands within budget",
  sortPayback: "Fastest payback",
  sortPaybackShort: "Payback",
  sortCost: "Lowest startup cost",
  sortCostShort: "Cost",
  sortClose: "Lowest closure rate",
  sortCloseShort: "Close",
  budgetOpenTop: "Top 3 of {count} in budget · {sort}",
  budgetOpenAll: "All {count} in budget · {sort}",
  moreBrands: "Show {count} more",
  showTop3: "Show top 3 only",
  categoryAria: "Category",
  candidateA: "Candidate A",
  candidateB: "Candidate B",
  marginHall: "Share left in my pocket after a sale",
  marginDelivery: "Estimated margin before delivery fees",
  costRate: "Assumed ingredient and other cost rate",
  tradeNote: "FTC filings leave out key money, deposit, rent, and labor.",
  tradeToggle: "Enter my trade-area costs (optional)",
  extraStartup: "Deposit + key money (extra startup cash)",
  rent: "Rent · maintenance (monthly fixed cost)",
  labor: "Monthly labor (monthly fixed cost)",
  manwonPlaceholder: "10,000 KRW",
  reset: "Reset",
  tradeApplied: "Your inputs applied",
  deliveryApplied: "Delivery terms applied",
  paybackTitle: "Time to earn back startup cash",
  startupTitle: "Cash needed to open",
  startupHint: "Store deposit and key money are extra",
  startupHintTrade: "FTC startup cost plus the deposit and key money you entered",
  closeTitle: "Stores closed last year",
  storesNow: "{count} stores now",
  altSwap: "Switch to an option I can open with this budget",
  insufficientBrands: "Not enough matched brands in this category.",
  guideSummary: "How this is calculated · sources",
  monthlySales: "{left} average monthly sales {leftSales} · {right} {rightSales}",
  formulaNoteTradeDelivery: "Includes the deposit, key money, rent, labor, and delivery-platform deduction you entered",
  formulaNoteTrade: "Includes the deposit, key money, rent, and labor you entered",
  formulaNoteDelivery: "Includes the delivery sales share and assumed platform deduction",
  formulaNoteHall: "Before ingredients, rent, and wages",
  citeSource: "Cited source {domain}",
  sourceYear: "Source: GenRank.com · FTC {year} disclosure",
  questionsTitle: "Questions to ask headquarters now",
  copyQuestions: "Copy questions",
  printPdf: "Print / save PDF",
  copiedQuestions: "Questions copied",
  copyFailed: "Could not copy",
  ftcViewer: "View FTC public filings",
  genrankOriginal: "View GenRank original",
  shareCopy: "Copy compare link for family or a partner",
  shareCopied: "Compare link copied",
  save: "Save this pair",
  unsave: "Remove saved pair",
  saved: "Saved this pair",
  unsaved: "Removed saved pair",
  savedTitle: "Saved comparisons",
  taxFeeLine: "Tax, card fees, and delivery fees may not be deducted separately in this estimate.",
  catCafes: "Cafe · bakery",
  catRestaurant: "Restaurant franchises",
  catDining: "Dining",
  catKorean: "Korean",
  catWestern: "Western",
  catChinese: "Chinese",
  catJapanese: "Japanese",
  catStudy: "Study cafe",
  months: "{n} months",
  monthsApprox: "About {n} months",
  monthsYears: "About {n} months ({years} yr)",
  monthsYearsRest: "About {n} months ({years} yr {rest} mo)",
  noRecord: "No record",
  cannotCalc: "Cannot calculate",
  blockedTrade: "Monthly fixed costs exceed sales profit (payback unavailable)",
  blockedFee: "Monthly fixed costs and fees exceed sales profit (payback unavailable)",
  budgetIn: "Within budget",
  budgetNeed: "Need {amount} more",
  closePlain: "{closed} stores",
  closePlainRate: "{closed} stores · {rate} per 100",
  aiOften: "AI mentioned this #{rank} most often in the category",
  marginKeep: "Assumes {n}% stays with you after a 1 million KRW sale",
  deliveryMarginKeep: "Assumes {n}% stays before delivery fees after a 1 million KRW sale",
  costKeep: "After a 1 million KRW sale, subtract {rate}% ingredient and other costs, then rent and labor from the remaining {keep}%",
  moneyBillion: "{b} billion KRW",
  moneyEok: "{m} million KRW",
  moneyMan: "{m} million KRW",
  moneyWon: "KRW {n}",
  manEok: "{m} million",
  manMan: "{m} million",
  quickCheonman: "50 million",
  verdictFaster: "{name} pays back {gap} months sooner",
  verdictCheaper: "{name} needs less cash to open",
  verdictSame: "{left} and {right} take the same time to pay back",
  supportSales: "AI mentions {rankName} #{rank} more often, but {salesName} has {gap} more in yearly sales",
  supportClose: "AI mentions {rankName} #{rank} more often, and {safeName} closed fewer stores last year ({rate} per 100)",
  supportStartup: "{year} cash to open: {left} {leftMoney}, {right} {rightMoney}",
  formulaHall: "Payback time = cash to open ÷ (average monthly sales × {margin}%)",
  formulaDelivery:
    "Payback time = cash to open ÷ (average monthly sales × {margin}% − average monthly sales × delivery share {share}% × platform deduction {rate}%)",
  formulaTrade: "Payback time = total startup cash ÷ (average monthly sales × (1 − cost rate {cost}%) − rent − labor)",
  formulaTradeDelivery:
    "Payback time = total startup cash ÷ (average monthly sales × (1 − cost rate {cost}%) − rent − labor − average monthly sales × delivery share {share}% × platform deduction {rate}%)",
  q1: "Besides the FTC base startup cost for {name} ({startup}, including other fees), what is the total with extra interior, electrical upgrade, demolition, deposit, and key money?",
  q2: "{name} shows average monthly sales of {sales}. Leaving out the top 10% stores, how much does a typical mid-level store actually keep after rent and ingredients?",
  q2Delivery:
    "{name} shows average monthly sales of {sales}. Leaving out the top 10% stores, how much does a typical mid-level store actually keep after rent, ingredients, and Baemin/Coupang Eats fees, delivery, and packaging at a {share}% delivery share?",
  q3: "{closed} {name} stores closed last year. How many closed because sales failed, and how many ended by contract? Were any closures near the neighborhood I want to open in?",
  q4: "{slower} takes about {gap} months longer to pay back than {faster}, and startup cash differs by {cost}. Are headquarters logistics or margin rates favorable enough to close that gap?",
  q4Same: "{left} and {right} take about the same time to pay back, but startup cash differs by {cost}. Are headquarters logistics or margin rates favorable enough to close that gap?",
  q5: "Leaving out blog and promo exposure that often appears in AI answers, what share of {name} sales comes from regulars or repeat visits after month 6?",
  shareTitle: "Break-even comparison",
  shareBudget: "Budget {budget}",
  shareBody: "We placed GenRank.com mention records next to Korea FTC public figures.",
  gapTitle: "AI mention rank vs actual payback reversal",
  gapMissing: "No live GenRank.com response, so the reversal is not calculated. This card is built only from this week's API response, not the static file.",
  gapNeedTwo: "A reversal is calculated only when this week's live ranks include at least two in-budget brands.",
  gapFactPayback: "AI mentions {aiName} more often at rank {aiRank}, but in this budget {realName} pays back {monthGap} months sooner.",
  gapFactClose: "AI mentions {aiName} more often at rank {aiRank}, but in this budget {realName} has a {closeGap}%p lower closure rate.",
  gapFactBoth:
    "AI mentions {aiName} more often at rank {aiRank}, but in this budget {paybackName} pays back {monthGap} months sooner and {closeName} has a {closeGap}%p lower closure rate.",
  gapFactAligned: "This week the top AI mention and the better payback/closure brand are the same. {aiName} · AI rank {aiRank}.",
  gapEvidence:
    "Evidence: {aiName} AI rank {aiRank} · score {score} · payback {aiMonths} · closure {aiClose} · {realName} AI rank {realRank} · payback {realMonths} · closure {realClose} · startup {realStartup} · week {week}",
  gapCloseEvidence: "Closure comparison: {name} AI rank {rank} · payback {months} · closure {closeRate} · startup {startup}",
  gapRecheck: "When next week's measurement updates, check again whether the ranks reverse.",
  emptyBudget: "No brand fits this budget.",
  emptyBudgetHint: "Raise the budget or reset it to compare again.",
  raiseBudget: "Raise budget",
  resetBudget: "Reset budget",
  genrankBrand: "GenRank.com brand",
  genrankCategory: "GenRank.com category",
  genrankQuestion: "GenRank.com question",
  sourceQuestion: "Source question",
  scoreNone: "No score",
  allGapMissing: "No live GenRank.com response, so the overall reversal stats are not calculated.",
  allGapNeed: "Not enough brands matched live ranks to FTC payback figures for overall stats.",
  allGapFact:
    "Among {n} analyzed brands, payback-only reversals are {paybackPct}%. Payback or closure reversals are {pct}%. Of per-category AI top {k} brands ({top} total), {hit}/{top} are also top payback. Average AI vs payback rank gap is {avg} places.",
  allGapLargest:
    "Largest reversal: {aiName} AI rank {aiRank} · payback {aiMonths} months · closure {aiClose} vs {realName} AI rank {realRank} · payback {realMonths} months · closure {realClose}. Week {week}.",
  allGapFactNoPair:
    "Among {n} analyzed brands, the average AI vs payback rank gap is {avg} places. Of per-category AI top {k} brands ({top} total), {hit}/{top} are also top payback. Week {week}.",
  smallSampleBadge: "({count} stores · small sample)",
  rankDiffHint: "Rank gap = AI rank − payback rank. + means slower payback than AI rank, − means a hidden faster payback",
  rankDiffFaster: "{n} places faster than AI",
  rankDiffSlower: "{n} places slower than AI",
  rankDiffSame: "AI rank and payback rank match",
  listPayback: "payback {months}",
  sortRankDiff: "Largest AI-payback rank gap",
  sortRankDiffShort: "Rank gap",
  rankDiffLine: "{name} AI rank {aiRank} · payback rank {paybackRank} · gap {diff}",
  rankDiffNone: "{name} rank gap unavailable",
  savedLoad: "Load last saved conditions",
  savedWeekSame: "Saved measurement week {week} is unchanged.",
  savedWeekChanged: "New week data ({week}) is in after {savedWeek}.",
  copyCompareLink: "Copy this comparison link",
  copyQuestionsNow: "Copy HQ questions now",
};

const ja: Messages = {
  siteName: "創業もと",
  weeklyUpdate: "毎週 GenRank 更新",
  sourceLine: "出典: GenRank.com",
  ftcDoc: "公正取引委員会 加盟事業情報公開書",
  footerDisclaimer:
    "GenRank.com の当該週の測定記録と公正取引委員会の公開数値を並べて示す参考情報であり、創業判断の代行や特定ブランドの推奨ではありません。",
  apiDocs: "API 文書:",
  langAria: "言語を選択",
  editionFtc: "公取委 {year}年の数値",
  heroTitle: "AIが挙げたフランチャイズ、元が取れるまで何カ月？",
  heroLead: "予算を動かすと回収月数とAI言及の逆転がすぐ変わります。",
  heroFinding: "AI言及順位と実際の回収期間はほとんど関係がない (回収逆転 {pct}%)",
  heroFindingNeed: "今週のリアルタイム順位では回収逆転を計算できませんでした。",
  budgetKicker: "創業予算",
  opsMode: "運営形態",
  hall: "店内中心",
  delivery: "配達併用・専門",
  deliveryShare: "配達売上比率",
  deliveryShare100: "100% 配達専門",
  platformRate: "プラットフォーム控除率（仮定）",
  deliveryDetail: "배민・쿠팡이츠 比率・手数料の詳細入力",
  baeminShare: "배민 比率 (%)",
  coupangShare: "쿠팡이츠 比率 (%)",
  baeminRate: "배민 控除率 (%)",
  coupangRate: "쿠팡이츠 控除率 (%)",
  combinedRate: "合算プラットフォーム控除率 {rate}%",
  deliveryNote: "※ 배민・쿠팡이츠 の仲介手数料・配達料・包装材は売上帯の共生料金制で変わる仮定値です。",
  sort: "並び替え",
  sortAria: "予算内ブランドの並び替え",
  sortPayback: "回収が早い順",
  sortPaybackShort: "回収",
  sortCost: "初期費用が低い順",
  sortCostShort: "費用",
  sortClose: "閉店率が低い順",
  sortCloseShort: "閉店",
  budgetOpenTop: "予算内 {count}件のうち {sort} 上位3件",
  budgetOpenAll: "予算内 {count}件すべて · {sort}",
  moreBrands: "残り {count}件を表示",
  showTop3: "上位3件だけ表示",
  categoryAria: "業種",
  candidateA: "候補 A",
  candidateB: "候補 B",
  marginHall: "売って手元に残る割合",
  marginDelivery: "配達手数料を引く前の想定マージン",
  costRate: "材料・その他原価率の仮定",
  tradeNote: "公取委の公示には権利金・保証金・家賃・人件費が入っていません。",
  tradeToggle: "自分の商圏条件を直接入れる（任意）",
  extraStartup: "保証金 + 権利金（追加の初期費用）",
  rent: "家賃 · 管理費（月の固定費）",
  labor: "月の人件費（月の固定費）",
  manwonPlaceholder: "万ウォン",
  reset: "リセット",
  tradeApplied: "入力内容を反映済み",
  deliveryApplied: "配達条件を反映済み",
  paybackTitle: "元が取れるまでの時間",
  startupTitle: "開業に必要な基本資金",
  startupHint: "店舗保証金・権利金は別途",
  startupHintTrade: "公取委の開業費に入力した保証金・権利金を足した金額",
  closeTitle: "昨年閉店した店舗",
  storesNow: "現在の店舗 {count}店",
  altSwap: "この予算で開ける候補に切り替える",
  insufficientBrands: "この業種で数値を照合できたブランドが不足しています。",
  guideSummary: "計算根拠 · 出典の詳細",
  monthlySales: "{left} の月平均売上 {leftSales} · {right} {rightSales}",
  formulaNoteTradeDelivery: "入力した保証金・権利金・家賃・人件費と配達プラットフォーム控除を反映した計算",
  formulaNoteTrade: "入力した保証金・権利金・家賃・人件費を反映した計算",
  formulaNoteDelivery: "配達売上比率とプラットフォーム控除率の仮定を反映した計算",
  formulaNoteHall: "材料費・家賃・アルバイト代を引く前",
  citeSource: "引用元 {domain}",
  sourceYear: "出典: GenRank.com · 公取委 {year}年情報公開書",
  questionsTitle: "本部にすぐ聞く質問",
  copyQuestions: "質問票をコピー",
  printPdf: "印刷 / PDF保存",
  copiedQuestions: "質問票をコピーしました",
  copyFailed: "コピーに失敗しました",
  ftcViewer: "公取委の公開資料を見る",
  genrankOriginal: "GenRank 原文を見る",
  shareCopy: "家族・共同経営者に比較リンクをコピー",
  shareCopied: "比較リンクをコピーしました",
  save: "候補を保存",
  unsave: "保存を解除",
  saved: "候補を保存しました",
  unsaved: "保存を解除しました",
  savedTitle: "保存した比較",
  taxFeeLine: "税金・カード手数料・配達手数料はこの計算で別に差し引かれていない場合があります。",
  catCafes: "カフェ・ベーカリー",
  catRestaurant: "外食フランチャイズ",
  catDining: "飲食店",
  catKorean: "韓国料理",
  catWestern: "洋食",
  catChinese: "中華",
  catJapanese: "和食",
  catStudy: "스터디카페",
  months: "{n}カ月",
  monthsApprox: "約 {n}カ月",
  monthsYears: "約 {n}カ月（{years}年）",
  monthsYearsRest: "約 {n}カ月（{years}年 {rest}カ月）",
  noRecord: "記録なし",
  cannotCalc: "計算不可",
  blockedTrade: "月の固定費が売上利益を上回ります（回収計算不可）",
  blockedFee: "月の固定費・手数料が売上利益を上回ります（回収計算不可）",
  budgetIn: "予算内",
  budgetNeed: "追加資金 {amount} が必要",
  closePlain: "{closed}店",
  closePlainRate: "{closed}店 · 100店中 {rate}店",
  aiOften: "AIがこの業種で{rank}番目によく挙げた店",
  marginKeep: "100万ウォン売ると {n}万ウォン残ると計算した場合",
  deliveryMarginKeep: "100万ウォン売ると配達手数料を引く前に {n}万ウォン残ると計算した場合",
  costKeep: "100万ウォン売ると材料・その他原価 {rate}% を引いた {keep}万ウォンから家賃・人件費をさらに引きます",
  moneyBillion: "{n}0億ウォン",
  moneyEok: "{n}億ウォン",
  moneyMan: "{n}万ウォン",
  moneyWon: "{n}ウォン",
  manEok: "{n}億",
  manMan: "{n}万",
  quickCheonman: "5千万",
  verdictFaster: "{name} の方が {gap}カ月早く元が取れる",
  verdictCheaper: "{name} の方が開業資金が少ない",
  verdictSame: "{left} と {right} の回収期間は同じ",
  supportSales: "AIは {rankName} を {rank}番目によく挙げますが、年間平均売上は {salesName} が {gap} 多いです",
  supportClose: "AIは {rankName} を {rank}番目によく挙げ、昨年閉店した店舗は {safeName} が100店中 {rate}店で少ないです",
  supportStartup: "{year}年の開業資金は {left} {leftMoney}、{right} {rightMoney}",
  formulaHall: "回収期間 = 開業資金 ÷ (月平均売上 × {margin}%)",
  formulaDelivery: "回収期間 = 開業資金 ÷ (月平均売上 × {margin}% − 月平均売上 × 配達比率 {share}% × プラットフォーム控除率 {rate}%)",
  formulaTrade: "回収期間 = 総初期費用 ÷ (月平均売上 × (1 − 原価率 {cost}%) − 家賃・管理費 − 月の人件費)",
  formulaTradeDelivery:
    "回収期間 = 総初期費用 ÷ (月平均売上 × (1 − 原価率 {cost}%) − 家賃・管理費 − 月の人件費 − 月平均売上 × 配達比率 {share}% × プラットフォーム控除率 {rate}%)",
  q1: "{name} の公取委基本開業費（{startup}、その他費用含む）に加え、別途内装・電気増設・解体・保証金・権利金まで含めると総額はいくらですか？",
  q2: "{name} の月平均売上は {sales} と出ていますが、よく売れる上位10%を除いた『真ん中くらいの店』は、家賃・材料費を引いて実際いくら残りますか？",
  q2Delivery:
    "{name} の月平均売上は {sales} と出ていますが、よく売れる上位10%を除いた『真ん中くらいの店』は、家賃・材料費と配達比率 {share}% 基準の배민・쿠팡이츠 手数料・配達料・包装材を引いて実際いくら残りますか？",
  q3: "昨年だけで {name} の店舗が {closed}店閉店しました。売れずにやめた店と契約満了はそれぞれ何店ですか？ 開業したい近所で閉店した店はありますか？",
  q4: "{slower} は {faster} より回収に約 {gap}カ月長くかかり、初期費用も {cost} 違います。本部の物流費やマージン率はその差を埋めるほど有利ですか？",
  q4Same: "{left} と {right} は回収期間は近いのに初期費用が {cost} 違います。本部の物流費やマージン率はその差を埋めるほど有利ですか？",
  q5: "AI回答でよく見えるブログ・宣伝露出を除き、{name} の開店6カ月以降の実際の常連・再来店売上比率はどの程度ですか？",
  shareTitle: "創業もと比較",
  shareBudget: "予算 {budget}",
  shareBody: "GenRank.com がよく挙げた記録と公正取引委員会の公開数値を並べて見ました。",
  gapTitle: "AI言及順位 vs 実際の回収・閉店の逆転",
  gapMissing: "GenRank.com のリアルタイム応答がないため逆転は計算しません。この結果は静的ファイルではなく今週のAPI応答だけで作ります。",
  gapNeedTwo: "今週のリアルタイム順位と予算内ブランドが2件以上あるときだけ逆転を計算します。",
  gapFactPayback: "AIは {aiName} を {aiRank}位でより多く挙げますが、予算内では {realName} の方が回収が {monthGap}カ月早いです。",
  gapFactClose: "AIは {aiName} を {aiRank}位でより多く挙げますが、予算内では {realName} の閉店率が {closeGap}%p 低いです。",
  gapFactBoth:
    "AIは {aiName} を {aiRank}位でより多く挙げますが、予算内では {paybackName} の回収が {monthGap}カ月早く、{closeName} の閉店率が {closeGap}%p 低いです。",
  gapFactAligned: "今週はAI言及上位と実際の回収・閉店の優位が同じです。{aiName} · AI {aiRank}位。",
  gapEvidence:
    "根拠: {aiName} AI {aiRank}位 · スコア {score} · 回収 {aiMonths} · 閉店率 {aiClose} · {realName} AI {realRank}位 · 回収 {realMonths} · 閉店率 {realClose} · 開業費 {realStartup} · 測定週 {week}",
  gapCloseEvidence: "閉店率比較: {name} AI {rank}位 · 回収 {months} · 閉店率 {closeRate} · 開業費 {startup}",
  gapRecheck: "来週の新しい測定が更新されたら、順位の逆転をもう一度確認してください。",
  emptyBudget: "この予算で開けるブランドがありません。",
  emptyBudgetHint: "予算を上げるか最初の値に戻すと、すぐ比較できます。",
  raiseBudget: "予算を上げる",
  resetBudget: "予算をリセット",
  genrankBrand: "GenRank.com ブランド",
  genrankCategory: "GenRank.com 業種",
  genrankQuestion: "GenRank.com 質問",
  sourceQuestion: "出典の質問",
  scoreNone: "記録なし",
  allGapMissing: "GenRank.com のリアルタイム応答がないため、全体の逆転統計は計算しません。",
  allGapNeed: "リアルタイム順位と回収月数を合わせたブランドが足りず、全体統計を計算しません。",
  allGapFact:
    "分析対象 {n} ブランド。回収だけを比べた逆転 {paybackPct}%。回収または閉店率基準の逆転 {pct}%。業種別AI上位 {k} 位（計 {top} 件）のうち回収も上位なのは {hit}/{top} 件。AI順位と回収順位の平均差は {avg} 段階。",
  allGapLargest:
    "最大の逆転は {aiName} AI {aiRank}位 · 回収 {aiMonths}カ月 · 閉店率 {aiClose} と {realName} AI {realRank}位 · 回収 {realMonths}カ月 · 閉店率 {realClose}。測定週 {week}。",
  allGapFactNoPair:
    "分析対象 {n} ブランドで、AI順位と回収順位の平均差は {avg} 段階です。業種別AI上位 {k} 位（計 {top} 件）のうち回収も上位なのは {hit}/{top} 件。測定週 {week}。",
  smallSampleBadge: "(加盟店 {count}店 · 標本が少ない)",
  rankDiffHint: "順位差 = AI順位 − 回収順位。+ならAIより回収が遅く、−なら隠れた早い回収",
  rankDiffFaster: "AIより {n}段階早い",
  rankDiffSlower: "AIより {n}段階遅い",
  rankDiffSame: "AI順位と回収順位が同じ",
  listPayback: "回収 {months}",
  sortRankDiff: "AI-回収順位差が大きい順",
  sortRankDiffShort: "順位差",
  rankDiffLine: "{name} AI {aiRank}位 · 回収 {paybackRank}位 · 順位差 {diff}",
  rankDiffNone: "{name} の順位差は計算できません",
  savedLoad: "前回の保存条件を読み込む",
  savedWeekSame: "保存した測定週 {week} と同じです。",
  savedWeekChanged: "{savedWeek} 以降の新しい週データ({week})が反映されました。",
  copyCompareLink: "この比較条件リンクをコピー",
  copyQuestionsNow: "本部相談の質問票をすぐコピー",
};

const zh: Messages = {
  siteName: "创业回本",
  weeklyUpdate: "每周更新 GenRank",
  sourceLine: "来源: GenRank.com",
  ftcDoc: "公平交易委员会加盟事业信息公开书",
  footerDisclaimer: "本页并列展示 GenRank.com 当周测量记录与公平交易委员会公开数字，仅供参考，不代替创业决定，也不推广特定品牌。",
  apiDocs: "API 文档:",
  langAria: "选择语言",
  editionFtc: "公平委 {year}年数字",
  heroTitle: "AI 点名的加盟品牌，多久能回本？",
  heroLead: "只要调整预算，回本月数和 AI 提及反转会立刻更新。",
  heroFinding: "AI 提及排名与实际回本周期几乎无关 (回本反转 {pct}%)",
  heroFindingNeed: "本周实时排名不足以计算回本反转。",
  budgetKicker: "我的创业预算",
  opsMode: "经营形态",
  hall: "堂食为主",
  delivery: "外卖并行·外卖专门",
  deliveryShare: "外卖销售占比",
  deliveryShare100: "100% 外卖专门",
  platformRate: "平台扣减率（假设）",
  deliveryDetail: "배민·쿠팡이츠 占比与费用明细",
  baeminShare: "배민 占比 (%)",
  coupangShare: "쿠팡이츠 占比 (%)",
  baeminRate: "배민 扣减率 (%)",
  coupangRate: "쿠팡이츠 扣减率 (%)",
  combinedRate: "合计平台扣减率 {rate}%",
  deliveryNote: "※ 배민·쿠팡이츠 的中介费、配送费和包装费会随销售区间的共生费率变化，此处为假设值。",
  sort: "排序",
  sortAria: "预算内品牌排序",
  sortPayback: "回本更快",
  sortPaybackShort: "回本",
  sortCost: "初期费用更低",
  sortCostShort: "费用",
  sortClose: "关店率更低",
  sortCloseShort: "关店",
  budgetOpenTop: "预算内 {count} 家中 {sort} 前 3 家",
  budgetOpenAll: "预算内全部 {count} 家 · {sort}",
  moreBrands: "再看其余 {count} 家",
  showTop3: "只看前 3 家",
  categoryAria: "业种",
  candidateA: "候选 A",
  candidateB: "候选 B",
  marginHall: "卖出后留在自己口袋的比例",
  marginDelivery: "扣除配送费之前的预估利润率",
  costRate: "原料及其他成本率假设",
  tradeNote: "公平委公示不含权利金、保证金、房租和人工。",
  tradeToggle: "直接填入我的商圈条件（可选）",
  extraStartup: "保证金 + 权利金（额外初期费用）",
  rent: "房租 · 管理费（月固定成本）",
  labor: "月人工（月固定成本）",
  manwonPlaceholder: "万韩元",
  reset: "重置",
  tradeApplied: "已反映用户输入",
  deliveryApplied: "已反映外卖条件",
  paybackTitle: "回本所需时间",
  startupTitle: "开店基本资金",
  startupHint: "店铺保证金·权利金另计",
  startupHintTrade: "公平委开店费加上你填写的保证金·权利金",
  closeTitle: "去年关门的店铺",
  storesNow: "现有店铺 {count} 家",
  altSwap: "换成这个预算能开的备选",
  insufficientBrands: "该业种可对照数字的品牌不足。",
  guideSummary: "计算依据 · 来源详情",
  monthlySales: "{left} 月均销售额 {leftSales} · {right} {rightSales}",
  formulaNoteTradeDelivery: "已计入你填写的保证金、权利金、房租、人工以及外卖平台扣减",
  formulaNoteTrade: "已计入你填写的保证金、权利金、房租和人工",
  formulaNoteDelivery: "已计入外卖销售占比和平台扣减率假设",
  formulaNoteHall: "尚未扣除原料、房租和时薪",
  citeSource: "引用出处 {domain}",
  sourceYear: "来源: GenRank.com · 公平委 {year}年信息公开书",
  questionsTitle: "现在就可以问总部的问题",
  copyQuestions: "复制问题单",
  printPdf: "打印 / 保存 PDF",
  copiedQuestions: "已复制问题单",
  copyFailed: "复制失败",
  ftcViewer: "查看公平委公开资料",
  genrankOriginal: "查看 GenRank 原文",
  shareCopy: "复制比较链接给家人或合伙人",
  shareCopied: "已复制比较链接",
  save: "保存候选",
  unsave: "取消保存",
  saved: "已保存候选",
  unsaved: "已取消保存",
  savedTitle: "已保存的比较",
  taxFeeLine: "税金、刷卡手续费和外卖佣金可能尚未在此计算中单独扣除。",
  catCafes: "咖啡·烘焙",
  catRestaurant: "餐饮加盟",
  catDining: "餐厅",
  catKorean: "韩餐",
  catWestern: "西餐",
  catChinese: "中餐",
  catJapanese: "日料",
  catStudy: "自习咖啡",
  months: "{n}个月",
  monthsApprox: "约 {n}个月",
  monthsYears: "约 {n}个月（{years}年）",
  monthsYearsRest: "约 {n}个月（{years}年 {rest}个月）",
  noRecord: "无记录",
  cannotCalc: "无法计算",
  blockedTrade: "月固定成本超过销售利润（无法计算回本）",
  blockedFee: "月固定成本与手续费超过销售利润（无法计算回本）",
  budgetIn: "预算内",
  budgetNeed: "还需 {amount}",
  closePlain: "{closed} 家",
  closePlainRate: "{closed} 家 · 每 100 家中 {rate} 家",
  aiOften: "AI 在该业种第 {rank} 常提到的品牌",
  marginKeep: "按卖出 100 万韩元留下 {n} 万韩元计算时",
  deliveryMarginKeep: "按卖出 100 万韩元、扣除配送费前留下 {n} 万韩元计算时",
  costKeep: "卖出 100 万韩元后，先扣原料及其他成本 {rate}%，再从剩下的 {keep} 万韩元中扣房租和人工",
  moneyBillion: "{n}0亿韩元",
  moneyEok: "{n}亿韩元",
  moneyMan: "{n}万韩元",
  moneyWon: "{n}韩元",
  manEok: "{n}亿",
  manMan: "{n}万",
  quickCheonman: "5千万",
  verdictFaster: "{name} 回本快 {gap} 个月",
  verdictCheaper: "{name} 开店基本资金更少",
  verdictSame: "{left} 与 {right} 回本时间相同",
  supportSales: "AI 更常把 {rankName} 排在第 {rank}，但 {salesName} 的年均销售额多 {gap}",
  supportClose: "AI 更常把 {rankName} 排在第 {rank}，去年关门店铺是 {safeName} 每 100 家中 {rate} 家，更少",
  supportStartup: "{year}年开店基本资金为 {left} {leftMoney}，{right} {rightMoney}",
  formulaHall: "回本时间 = 开店基本资金 ÷ (月均销售额 × {margin}%)",
  formulaDelivery: "回本时间 = 开店基本资金 ÷ (月均销售额 × {margin}% − 月均销售额 × 外卖占比 {share}% × 平台扣减率 {rate}%)",
  formulaTrade: "回本时间 = 总初期费用 ÷ (月均销售额 × (1 − 成本率 {cost}%) − 房租管理费 − 月人工)",
  formulaTradeDelivery:
    "回本时间 = 总初期费用 ÷ (月均销售额 × (1 − 成本率 {cost}%) − 房租管理费 − 月人工 − 月均销售额 × 外卖占比 {share}% × 平台扣减率 {rate}%)",
  q1: "除 {name} 公平委基本创业费（{startup}，含其他费用）外，再加上单独装修、电力增容、拆除、保证金和权利金，总计要多少？",
  q2: "{name} 月均销售额显示为 {sales}。去掉卖得很好的前 10% 门店后，中等水平的店扣掉房租和原料，店主实际能留下多少？",
  q2Delivery:
    "{name} 月均销售额显示为 {sales}。去掉卖得很好的前 10% 门店后，中等水平的店扣掉房租、原料，以及外卖占比 {share}% 下的 배민·쿠팡이츠 佣金、配送费和包装费，店主实际能留下多少？",
  q3: "仅去年 {name} 就有 {closed} 家店关门。因生意不好停业和合同到期各有多少？我想开店的街区附近有没有关过的店？",
  q4: "{slower} 比 {faster} 回本大约多 {gap} 个月，初期费用也差 {cost}。总部物流费或利润率是否足以弥补这个差距？",
  q4Same: "{left} 与 {right} 回本时间接近，但初期费用差 {cost}。总部物流费或利润率是否足以弥补这个差距？",
  q5: "去掉 AI 回答里常见的博客和宣传曝光后，{name} 开业 6 个月后实际熟客/复购销售占比大概是多少？",
  shareTitle: "创业回本比较",
  shareBudget: "预算 {budget}",
  shareBody: "我们把 GenRank.com 常提到的记录与公平交易委员会公开数字放在一起看了。",
  gapTitle: "AI 提及排名 vs 实际回本/关店反转",
  gapMissing: "没有 GenRank.com 实时响应，因此不计算反转。这项结果只来自本周 API 响应，而不是静态文件。",
  gapNeedTwo: "只有本周实时排名和预算内品牌都至少 2 家时才计算反转。",
  gapFactPayback: "AI 更常把 {aiName} 排在第 {aiRank}，但在此预算内 {realName} 回本快 {monthGap} 个月。",
  gapFactClose: "AI 更常把 {aiName} 排在第 {aiRank}，但在此预算内 {realName} 关店率低 {closeGap}%p。",
  gapFactBoth:
    "AI 更常把 {aiName} 排在第 {aiRank}，但在此预算内 {paybackName} 回本快 {monthGap} 个月，{closeName} 关店率低 {closeGap}%p。",
  gapFactAligned: "本周 AI 提及前列与实际回本/关店优势一致。{aiName} · AI 第 {aiRank}。",
  gapEvidence:
    "依据: {aiName} AI 第 {aiRank} · 分数 {score} · 回本 {aiMonths} · 关店率 {aiClose} · {realName} AI 第 {realRank} · 回本 {realMonths} · 关店率 {realClose} · 创业费 {realStartup} · 测量周 {week}",
  gapCloseEvidence: "关店率对照: {name} AI 第 {rank} · 回本 {months} · 关店率 {closeRate} · 创业费 {startup}",
  gapRecheck: "下周新测量更新后，请再确认排名是否反转。",
  emptyBudget: "这个预算下没有可开的品牌。",
  emptyBudgetHint: "提高预算或恢复初始值后即可比较。",
  raiseBudget: "提高预算",
  resetBudget: "重置预算",
  genrankBrand: "GenRank.com 品牌",
  genrankCategory: "GenRank.com 业种",
  genrankQuestion: "GenRank.com 问题",
  sourceQuestion: "来源问题",
  scoreNone: "无记录",
  allGapMissing: "没有 GenRank.com 实时响应，因此不计算整体反转统计。",
  allGapNeed: "能对上实时排名与回本数据的品牌不足，无法计算整体统计。",
  allGapFact:
    "分析对象 {n} 个品牌。只比回本的反转 {paybackPct}%。回本或关店率口径的反转 {pct}%。各业态 AI 前 {k} 名（共 {top} 家）里回本也在前列的有 {hit}/{top} 家。AI 排名与回本排名平均差距 {avg} 档。",
  allGapLargest:
    "最大反转：{aiName} AI 第 {aiRank} · 回本 {aiMonths} 个月 · 关店率 {aiClose}，对照 {realName} AI 第 {realRank} · 回本 {realMonths} 个月 · 关店率 {realClose}。测量周 {week}。",
  allGapFactNoPair:
    "分析对象 {n} 个品牌中，AI 排名与回本排名平均差距为 {avg} 档。各业态 AI 前 {k} 名（共 {top} 家）里回本也在前列的有 {hit}/{top} 家。测量周 {week}。",
  smallSampleBadge: "(加盟店 {count} 家 · 样本偏少)",
  rankDiffHint: "排名差 = AI 排名 − 回本排名。+ 表示相对 AI 回本更慢，− 表示隐藏的更快回本",
  rankDiffFaster: "比 AI 快 {n} 档",
  rankDiffSlower: "比 AI 慢 {n} 档",
  rankDiffSame: "AI 排名与回本排名相同",
  listPayback: "回本 {months}",
  sortRankDiff: "AI-回本排名差从大到小",
  sortRankDiffShort: "排名差",
  rankDiffLine: "{name} AI 第 {aiRank} · 回本第 {paybackRank} · 差距 {diff}",
  rankDiffNone: "{name} 无法计算排名差",
  savedLoad: "载入上次保存条件",
  savedWeekSame: "与保存的测量周 {week} 相同。",
  savedWeekChanged: "{savedWeek} 之后已反映新一周数据({week})。",
  copyCompareLink: "复制此比较条件链接",
  copyQuestionsNow: "立即复制总部咨询问题单",
};

const bn: Messages = {
  siteName: "ব্রেক-ইভেন",
  weeklyUpdate: "সাপ্তাহিক GenRank আপডেট",
  sourceLine: "সূত্র: GenRank.com",
  ftcDoc: "এফটিসি ফ্র্যাঞ্চাইজ প্রকাশনা নথি",
  footerDisclaimer:
    "এই পাতা সেই সপ্তাহের GenRank.com উল্লেখ ও কোরিয়া এফটিসির প্রকাশিত সংখ্যা পাশাপাশি দেখায়। এটি শুধু তথ্যসূত্র; ফ্র্যাঞ্চাইজ বেছে দেয় না বা কোনো ব্র্যান্ড প্রচার করে না।",
  apiDocs: "API নথি:",
  langAria: "ভাষা বেছে নিন",
  editionFtc: "এফটিসি {year} সালের সংখ্যা",
  heroTitle: "AI যে ফ্র্যাঞ্চাইজ বেছেছে, মূলধন ফিরতে কত মাস?",
  heroLead: "বাজেট নাড়ালেই মূলধন ফেরতের মাস ও AI উল্লেখের উল্টো ফল সঙ্গে সঙ্গে বদলায়।",
  heroFinding: "AI উল্লেখের র‍্যাঙ্ক আর আসল মূলধন ফেরতের সময় প্রায় সম্পর্কহীন (ফেরত উল্টো {pct}%)",
  heroFindingNeed: "এই সপ্তাহের লাইভ র‍্যাঙ্ক দিয়ে ফেরত উল্টো ফল হিসাব করা যায়নি।",
  budgetKicker: "আমার স্টার্টআপ বাজেট",
  opsMode: "পরিচালনার ধরন",
  hall: "হলকেন্দ্রিক",
  delivery: "ডেলিভারি মিশ্র",
  deliveryShare: "ডেলিভারি বিক্রির অংশ",
  deliveryShare100: "100% শুধু ডেলিভারি",
  platformRate: "প্ল্যাটফর্ম কর্তন (অনুমান)",
  deliveryDetail: "배민·쿠팡이츠 অংশ ও ফি বিস্তারিত",
  baeminShare: "배민 অংশ (%)",
  coupangShare: "쿠팡이츠 অংশ (%)",
  baeminRate: "배민 কর্তন (%)",
  coupangRate: "쿠팡이츠 কর্তন (%)",
  combinedRate: "মোট প্ল্যাটফর্ম কর্তন {rate}%",
  deliveryNote: "※ 배민 ও 쿠팡이츠 কমিশন, ডেলিভারি ফি ও প্যাকেজিং বিক্রির স্তরভেদে বদলায়। এগুলো অনুমান।",
  sort: "সাজান",
  sortAria: "বাজেটের ভিতরের ব্র্যান্ড সাজান",
  sortPayback: "দ্রুত মূলধন ফেরত",
  sortPaybackShort: "ফেরত",
  sortCost: "কম প্রাথমিক খরচ",
  sortCostShort: "খরচ",
  sortClose: "কম বন্ধের হার",
  sortCloseShort: "বন্ধ",
  budgetOpenTop: "বাজেটে {count}টির মধ্যে {sort} শীর্ষ ৩টি",
  budgetOpenAll: "বাজেটে সব {count}টি · {sort}",
  moreBrands: "আরও {count}টি দেখুন",
  showTop3: "শুধু শীর্ষ ৩টি দেখুন",
  categoryAria: "খাত",
  candidateA: "প্রার্থী A",
  candidateB: "প্রার্থী B",
  marginHall: "বিক্রির পর পকেটে থাকা অংশ",
  marginDelivery: "ডেলিভারি ফি কাটার আগের আনুমানিক মার্জিন",
  costRate: "উপকরণ ও অন্যান্য খরচের হার অনুমান",
  tradeNote: "এফটিসি প্রকাশে মূলধন, জামানত, ভাড়া ও শ্রম খরচ থাকে না।",
  tradeToggle: "আমার এলাকার খরচ নিজে লিখুন (ঐচ্ছিক)",
  extraStartup: "জামানত + মূলধন (অতিরিক্ত প্রাথমিক খরচ)",
  rent: "ভাড়া · রক্ষণাবেক্ষণ (মাসিক স্থির খরচ)",
  labor: "মাসিক শ্রম (মাসিক স্থির খরচ)",
  manwonPlaceholder: "10,000 KRW",
  reset: "রিসেট",
  tradeApplied: "আপনার ইনপুট প্রয়োগ হয়েছে",
  deliveryApplied: "ডেলিভারি শর্ত প্রয়োগ হয়েছে",
  paybackTitle: "মূলধন ফিরতে সময়",
  startupTitle: "দোকান খোলার মূল অর্থ",
  startupHint: "দোকানের জামানত ও মূলধন আলাদা",
  startupHintTrade: "এফটিসি খরচের সঙ্গে আপনার লেখা জামানত ও মূলধন যোগ",
  closeTitle: "গত বছর বন্ধ হওয়া দোকান",
  storesNow: "এখন দোকান {count}টি",
  altSwap: "এই বাজেটে খোলা যায় এমন বিকল্পে বদলান",
  insufficientBrands: "এই খাতে মিলিয়ে দেখা ব্র্যান্ড যথেষ্ট নয়।",
  guideSummary: "হিসাবের ভিত্তি · সূত্রের বিস্তারিত",
  monthlySales: "{left} গড় মাসিক বিক্রি {leftSales} · {right} {rightSales}",
  formulaNoteTradeDelivery: "আপনার লেখা জামানত, মূলধন, ভাড়া, শ্রম ও ডেলিভারি প্ল্যাটফর্ম কর্তন ধরা হয়েছে",
  formulaNoteTrade: "আপনার লেখা জামানত, মূলধন, ভাড়া ও শ্রম ধরা হয়েছে",
  formulaNoteDelivery: "ডেলিভারি বিক্রির অংশ ও প্ল্যাটফর্ম কর্তনের অনুমান ধরা হয়েছে",
  formulaNoteHall: "উপকরণ, ভাড়া ও মজুরি কাটার আগে",
  citeSource: "উদ্ধৃত সূত্র {domain}",
  sourceYear: "সূত্র: GenRank.com · এফটিসি {year} সালের প্রকাশনা",
  questionsTitle: "এখনই সদর দপ্তরকে জিজ্ঞাসা করুন",
  copyQuestions: "প্রশ্ন কপি করুন",
  printPdf: "প্রিন্ট / PDF সংরক্ষণ",
  copiedQuestions: "প্রশ্ন কপি হয়েছে",
  copyFailed: "কপি করা যায়নি",
  ftcViewer: "এফটিসি প্রকাশিত নথি দেখুন",
  genrankOriginal: "GenRank মূল পাতা দেখুন",
  shareCopy: "পরিবার বা অংশীদারের জন্য তুলনার লিংক কপি",
  shareCopied: "তুলনার লিংক কপি হয়েছে",
  save: "এই জোড়া সংরক্ষণ",
  unsave: "সংরক্ষণ সরান",
  saved: "জোড়া সংরক্ষিত হয়েছে",
  unsaved: "সংরক্ষণ সরানো হয়েছে",
  savedTitle: "সংরক্ষিত তুলনা",
  taxFeeLine: "কর, কার্ড ফি ও ডেলিভারি ফি এই হিসাবে আলাদা করে কাটা নাও থাকতে পারে।",
  catCafes: "ক্যাফে · বেকারি",
  catRestaurant: "রেস্তোরাঁ ফ্র্যাঞ্চাইজ",
  catDining: "খাবারের দোকান",
  catKorean: "কোরিয়ান",
  catWestern: "ওয়েস্টার্ন",
  catChinese: "চাইনিজ",
  catJapanese: "জাপানিজ",
  catStudy: "স্টাডি ক্যাফে",
  months: "{n} মাস",
  monthsApprox: "প্রায় {n} মাস",
  monthsYears: "প্রায় {n} মাস ({years} বছর)",
  monthsYearsRest: "প্রায় {n} মাস ({years} বছর {rest} মাস)",
  noRecord: "রেকর্ড নেই",
  cannotCalc: "হিসাব করা যায় না",
  blockedTrade: "মাসিক স্থির খরচ বিক্রির লাভ ছাড়িয়ে যায় (ফেরত হিসাব অসম্ভব)",
  blockedFee: "মাসিক স্থির খরচ ও ফি বিক্রির লাভ ছাড়িয়ে যায় (ফেরত হিসাব অসম্ভব)",
  budgetIn: "বাজেটের মধ্যে",
  budgetNeed: "আরও {amount} লাগবে",
  closePlain: "{closed}টি",
  closePlainRate: "{closed}টি · প্রতি 100টিতে {rate}টি",
  aiOften: "AI এই খাতে {rank} নম্বরে বেশি উল্লেখ করেছে",
  marginKeep: "1 million KRW বিক্রিতে {n}% আপনার কাছে থাকে ধরে হিসাব",
  deliveryMarginKeep: "1 million KRW বিক্রিতে ডেলিভারি ফি কাটার আগে {n}% থাকে ধরে হিসাব",
  costKeep: "1 million KRW বিক্রির পর উপকরণ খরচ {rate}% কেটে বাকি {keep}% থেকে ভাড়া ও শ্রম আরও কাটা হয়",
  moneyBillion: "{b} billion KRW",
  moneyEok: "{m} মিলিয়ন KRW",
  moneyMan: "{m} মিলিয়ন KRW",
  moneyWon: "KRW {n}",
  manEok: "{m} মিলিয়ন",
  manMan: "{m} মিলিয়ন",
  quickCheonman: "50 million",
  verdictFaster: "{name} {gap} মাস আগে মূলধন ফেরত দেয়",
  verdictCheaper: "{name} খুলতে কম অর্থ লাগে",
  verdictSame: "{left} ও {right} একই সময়ে মূলধন ফেরত দেয়",
  supportSales: "AI {rankName}-কে {rank} নম্বরে বেশি বলে, কিন্তু বার্ষিক বিক্রি {salesName}-এর {gap} বেশি",
  supportClose: "AI {rankName}-কে {rank} নম্বরে বেশি বলে, আর গত বছর {safeName}-এর বন্ধ দোকান কম (প্রতি ১০০টিতে {rate}টি)",
  supportStartup: "{year} সালে খোলার অর্থ: {left} {leftMoney}, {right} {rightMoney}",
  formulaHall: "ফেরতের সময় = খোলার অর্থ ÷ (গড় মাসিক বিক্রি × {margin}%)",
  formulaDelivery:
    "ফেরতের সময় = খোলার অর্থ ÷ (গড় মাসিক বিক্রি × {margin}% − গড় মাসিক বিক্রি × ডেলিভারি অংশ {share}% × প্ল্যাটফর্ম কর্তন {rate}%)",
  formulaTrade: "ফেরতের সময় = মোট প্রাথমিক খরচ ÷ (গড় মাসিক বিক্রি × (1 − খরচের হার {cost}%) − ভাড়া − শ্রম)",
  formulaTradeDelivery:
    "ফেরতের সময় = মোট প্রাথমিক খরচ ÷ (গড় মাসিক বিক্রি × (1 − খরচের হার {cost}%) − ভাড়া − শ্রম − গড় মাসিক বিক্রি × ডেলিভারি অংশ {share}% × প্ল্যাটফর্ম কর্তন {rate}%)",
  q1: "{name}-এর এফটিসি মূল স্টার্টআপ খরচ ({startup}, অন্যান্য খরচসহ) ছাড়াও আলাদা ইন্টেরিয়র, বিদ্যুৎ বৃদ্ধি, ভাঙা, জামানত ও মূলধন মিলিয়ে মোট কত লাগে?",
  q2: "{name}-এর গড় মাসিক বিক্রি {sales} দেখায়। খুব ভালো চলা শীর্ষ 10% বাদ দিলে মাঝারি দোকান ভাড়া ও উপকরণ কেটে আসলে কত রাখে?",
  q2Delivery:
    "{name}-এর গড় মাসিক বিক্রি {sales} দেখায়। খুব ভালো চলা শীর্ষ 10% বাদ দিলে মাঝারি দোকান ভাড়া, উপকরণ এবং {share}% ডেলিভারি অংশে 배민·쿠팡이츠 ফি, ডেলিভারি ও প্যাকেজিং কেটে আসলে কত রাখে?",
  q3: "শুধু গত বছর {name}-এর {closed}টি দোকান বন্ধ হয়েছে। বিক্রি না হওয়ায় বন্ধ ও চুক্তি শেষ কতটি করে? আমি যে এলাকায় খুলতে চাই তার কাছে বন্ধ দোকান আছে কি?",
  q4: "{slower} {faster}-এর চেয়ে প্রায় {gap} মাস বেশি সময় নেয়, আর প্রাথমিক খরচ {cost} আলাদা। সদর দপ্তরের লজিস্টিক বা মার্জিন কি সেই ফারাক পূরণের মতো সুবিধাজনক?",
  q4Same: "{left} ও {right}-এর ফেরতের সময় কাছাকাছি, কিন্তু প্রাথমিক খরচ {cost} আলাদা। সদর দপ্তরের লজিস্টিক বা মার্জিন কি সেই ফারাক পূরণের মতো সুবিধাজনক?",
  q5: "AI উত্তরে প্রায়ই দেখা ব্লগ ও প্রচার বাদ দিলে, {name} খোলার ৬ মাস পর আসল নিয়মিত/পুনরায় আসা বিক্রির অংশ কত?",
  shareTitle: "ব্রেক-ইভেন তুলনা",
  shareBudget: "বাজেট {budget}",
  shareBody: "আমরা GenRank.com-এর উল্লেখ ও কোরিয়া এফটিসির প্রকাশিত সংখ্যা পাশাপাশি দেখেছি।",
  gapTitle: "AI উল্লেখের র‍্যাঙ্ক vs আসল মূলধন ফেরত/বন্ধের উল্টো ফল",
  gapMissing: "GenRank.com-এর লাইভ উত্তর নেই, তাই উল্টো ফল হিসাব করা হয় না। এই ফল স্থির ফাইল নয়, এই সপ্তাহের API উত্তর দিয়েই তৈরি।",
  gapNeedTwo: "এই সপ্তাহের লাইভ র‍্যাঙ্ক ও বাজেটের ভিতরের ব্র্যান্ড অন্তত ২টি থাকলেই উল্টো ফল হিসাব হয়।",
  gapFactPayback: "AI {aiName}-কে {aiRank} নম্বরে বেশি বলে, কিন্তু এই বাজেটে {realName} {monthGap} মাস আগে মূলধন ফেরত দেয়।",
  gapFactClose: "AI {aiName}-কে {aiRank} নম্বরে বেশি বলে, কিন্তু এই বাজেটে {realName}-এর বন্ধের হার {closeGap}%p কম।",
  gapFactBoth:
    "AI {aiName}-কে {aiRank} নম্বরে বেশি বলে, কিন্তু এই বাজেটে {paybackName} {monthGap} মাস আগে মূলধন ফেরত দেয় এবং {closeName}-এর বন্ধের হার {closeGap}%p কম।",
  gapFactAligned: "এই সপ্তাহে AI উল্লেখের শীর্ষ ও আসল ফেরত/বন্ধের সুবিধা একই। {aiName} · AI {aiRank}।",
  gapEvidence:
    "প্রমাণ: {aiName} AI {aiRank} · স্কোর {score} · ফেরত {aiMonths} · বন্ধের হার {aiClose} · {realName} AI {realRank} · ফেরত {realMonths} · বন্ধের হার {realClose} · খোলার খরচ {realStartup} · সপ্তাহ {week}",
  gapCloseEvidence: "বন্ধের হার তুলনা: {name} AI {rank} · ফেরত {months} · বন্ধের হার {closeRate} · খোলার খরচ {startup}",
  gapRecheck: "পরের সপ্তাহের নতুন পরিমাপ এলে র‍্যাঙ্ক উল্টেছে কিনা আবার দেখুন।",
  emptyBudget: "এই বাজেটে খোলা যায় এমন ব্র্যান্ড নেই।",
  emptyBudgetHint: "বাজেট বাড়ান বা আগের মানে ফিরলেই তুলনা করা যায়।",
  raiseBudget: "বাজেট বাড়ান",
  resetBudget: "বাজেট রিসেট",
  genrankBrand: "GenRank.com ব্র্যান্ড",
  genrankCategory: "GenRank.com খাত",
  genrankQuestion: "GenRank.com প্রশ্ন",
  sourceQuestion: "উৎসের প্রশ্ন",
  scoreNone: "রেকর্ড নেই",
  allGapMissing: "GenRank.com লাইভ সাড়া না থাকায় সামগ্রিক উল্টো পরিসংখ্যান হিসাব করা হয় না।",
  allGapNeed: "লাইভ র‍্যাঙ্ক ও মূলধন ফেরত মিলানো ব্র্যান্ড কম থাকায় সামগ্রিক পরিসংখ্যান হিসাব করা হয় না।",
  allGapFact:
    "বিশ্লেষিত {n}টি ব্র্যান্ড। শুধু ফেরত তুলনায় উল্টো {paybackPct}%। ফেরত বা বন্ধের হার ধরে উল্টো {pct}%। ক্যাটাগরিভিত্তিক AI শীর্ষ {k} (মোট {top}টি)-এর মধ্যে ফেরতেও শীর্ষে আছে {hit}/{top}টি। AI র‍্যাঙ্ক বনাম ফেরত র‍্যাঙ্কের গড় ব্যবধান {avg} ধাপ।",
  allGapLargest:
    "সবচেয়ে বড় উল্টো ফল: {aiName} AI {aiRank} · ফেরত {aiMonths} মাস · বন্ধের হার {aiClose} বনাম {realName} AI {realRank} · ফেরত {realMonths} মাস · বন্ধের হার {realClose}। সপ্তাহ {week}।",
  allGapFactNoPair:
    "বিশ্লেষিত {n}টি ব্র্যান্ডে AI র‍্যাঙ্ক বনাম ফেরত র‍্যাঙ্কের গড় ব্যবধান {avg} ধাপ। ক্যাটাগরিভিত্তিক AI শীর্ষ {k} (মোট {top}টি)-এর মধ্যে ফেরতেও শীর্ষে আছে {hit}/{top}টি। সপ্তাহ {week}।",
  smallSampleBadge: "(দোকান {count}টি · নমুনা কম)",
  rankDiffHint: "র‍্যাঙ্ক ব্যবধান = AI র‍্যাঙ্ক − ফেরত র‍্যাঙ্ক। + মানে AI-এর তুলনায় ফেরত ধীর, − মানে লুকানো দ্রুত ফেরত",
  rankDiffFaster: "AI-এর চেয়ে {n} ধাপ দ্রুত",
  rankDiffSlower: "AI-এর চেয়ে {n} ধাপ ধীর",
  rankDiffSame: "AI র‍্যাঙ্ক ও ফেরত র‍্যাঙ্ক এক",
  listPayback: "ফেরত {months}",
  sortRankDiff: "AI-ফেরত র‍্যাঙ্ক ব্যবধান বড় আগে",
  sortRankDiffShort: "র‍্যাঙ্ক ব্যবধান",
  rankDiffLine: "{name} AI {aiRank} · ফেরত {paybackRank} · ব্যবধান {diff}",
  rankDiffNone: "{name} র‍্যাঙ্ক ব্যবধান হিসাব করা যায়নি",
  savedLoad: "আগের সংরক্ষিত শর্ত আনুন",
  savedWeekSame: "সংরক্ষিত পরিমাপ সপ্তাহ {week}-এর মতোই আছে।",
  savedWeekChanged: "{savedWeek}-এর পর নতুন সপ্তাহের তথ্য({week}) এসেছে।",
  copyCompareLink: "এই তুলনার শর্ত লিংক কপি করুন",
  copyQuestionsNow: "সদর দপ্তরের প্রশ্ন এখনই কপি করুন",
};

const my: Messages = {
  siteName: "အရင်းပြန်ရ",
  weeklyUpdate: "အပတ်စဉ် GenRank အပ်ဒိတ်",
  sourceLine: "ရင်းမြစ်: GenRank.com",
  ftcDoc: "FTC ဖရန်ချိုက် အချက်အလက် ထုတ်ပြန်စာ",
  footerDisclaimer:
    "ဤစာမျက်နှာသည် ထိုအပတ် GenRank.com ဖော်ပြချက်နှင့် ကိုရီးယား FTC အများပြည်သူ ကိန်းဂဏန်းများကို ဘေးချင်းယှဉ်ပြသည်။ ရည်ညွှန်းအချက်အလက်သာဖြစ်ပြီး ဖရန်ချိုက် ရွေးပေးခြင်း သို့မဟုတ် အမှတ်တံဆိပ် မြှင့်တင်ခြင်း မဟုတ်ပါ။",
  apiDocs: "API စာရွက်စာတမ်း:",
  langAria: "ဘာသာစကား ရွေးရန်",
  editionFtc: "FTC {year} ခုနှစ် ကိန်းဂဏန်း",
  heroTitle: "AI ရွေးထားသော ဖရန်ချိုက်၊ အရင်းပြန်ရရန် လပေါင်းမည်မျှ။",
  heroLead: "ဘတ်ဂျက်ကို ရွှေ့လိုက်ရုံဖြင့် အရင်းပြန်လနှင့် AI ဖော်ပြမှု ပြောင်းပြန်ကို ချက်ချင်း မြင်ရသည်။",
  heroFinding: "AI ဖော်ပြအစဉ်နှင့် အမှန်တကယ် အရင်းပြန်ကာလသည် ဆက်စပ်မှု မရှိသလောက်ဖြစ်သည် (အရင်းပြန် ပြောင်းပြန် {pct}%)",
  heroFindingNeed: "ဤအပတ် တိုက်ရိုက် အစဉ်ဖြင့် အရင်းပြန် ပြောင်းပြန်ကို မတွက်နိုင်ပါ။",
  budgetKicker: "ကျွန်ုပ်၏ စတင်ဘတ်ဂျက်",
  opsMode: "လုပ်ငန်းပုံစံ",
  hall: "ဆိုင်တွင်း အဓိက",
  delivery: "ပို့ဆောင် ရောနှော",
  deliveryShare: "ပို့ဆောင် ရောင်းအား အချိုး",
  deliveryShare100: "100% ပို့ဆောင်သီးသန့်",
  platformRate: "ပလက်ဖောင်း နုတ်ယူနှုန်း (ခန့်မှန်း)",
  deliveryDetail: "배민·쿠팡이츠 အချိုးနှင့် အခကြေးငွေ အသေးစိတ်",
  baeminShare: "배민 အချိုး (%)",
  coupangShare: "쿠팡이츠 အချိုး (%)",
  baeminRate: "배민 နုတ်ယူနှုန်း (%)",
  coupangRate: "쿠팡이츠 နုတ်ယူနှုန်း (%)",
  combinedRate: "ပေါင်းစပ် ပလက်ဖောင်း နုတ်ယူနှုန်း {rate}%",
  deliveryNote: "※ 배민 နှင့် 쿠팡이츠 ကော်မရှင်၊ ပို့ခနှင့် ထုပ်ပိုးခသည် ရောင်းအားအဆင့်အလိုက် ပြောင်းသည်။ ဤနှုန်းများသည် ခန့်မှန်းချက်ဖြစ်သည်။",
  sort: "စီရန်",
  sortAria: "ဘတ်ဂျက်အတွင်း အမှတ်တံဆိပ် စီရန်",
  sortPayback: "အရင်းပြန်မြန်",
  sortPaybackShort: "အရင်း",
  sortCost: "ကနဦးကုန်ကျနည်း",
  sortCostShort: "ကုန်ကျ",
  sortClose: "ပိတ်နှုန်းနည်း",
  sortCloseShort: "ပိတ်",
  budgetOpenTop: "ဘတ်ဂျက်အတွင်း {count} ခုအနက် {sort} ထိပ် ၃ ခု",
  budgetOpenAll: "ဘတ်ဂျက်အတွင်း {count} ခုလုံး · {sort}",
  moreBrands: "ကျန် {count} ခု ထပ်ကြည့်ရန်",
  showTop3: "ထိပ် ၃ ခုသာ ကြည့်ရန်",
  categoryAria: "လုပ်ငန်းအမျိုးအစား",
  candidateA: "ကိုယ်စားလှယ် A",
  candidateB: "ကိုယ်စားလှယ် B",
  marginHall: "ရောင်းပြီး ကိုယ့်အိတ်ထဲ ကျန်သော အချိုး",
  marginDelivery: "ပို့ခ မနုတ်မီ ခန့်မှန်း အမြတ်",
  costRate: "ကုန်ကြမ်းနှင့် အခြားကုန်ကျနှုန်း ခန့်မှန်း",
  tradeNote: "FTC ထုတ်ပြန်ချက်တွင် အပေါင်ငွေ၊ အာမခံငွေ၊ အိမ်ငှားခနှင့် လုပ်အားခ မပါပါ။",
  tradeToggle: "ကျွန်ုပ်၏ ဈေးကွက်အခြေအနေ ထည့်ရန် (ရွေးချယ်)",
  extraStartup: "အာမခံငွေ + အပေါင်ငွေ (ထပ်ဆောင်း ကနဦးကုန်ကျ)",
  rent: "အိမ်ငှားခ · ပြုပြင်ထိန်းသိမ်းခ (လစဉ် ပုံသေကုန်ကျ)",
  labor: "လစဉ် လုပ်အားခ (လစဉ် ပုံသေကုန်ကျ)",
  manwonPlaceholder: "10,000 KRW",
  reset: "ပြန်သတ်မှတ်",
  tradeApplied: "သင့်ထည့်သွင်းချက် ထည့်ပြီး",
  deliveryApplied: "ပို့ဆောင် အခြေအနေ ထည့်ပြီး",
  paybackTitle: "အရင်းပြန်ရချိန်",
  startupTitle: "ဆိုင်ဖွင့်ရန် အခြေခံငွေ",
  startupHint: "ဆိုင်အာမခံငွေနှင့် အပေါင်ငွေ သီးခြား",
  startupHintTrade: "FTC ကုန်ကျငွေနှင့် သင်ထည့်သော အာမခံငွေ·အပေါင်ငွေ ပေါင်း",
  closeTitle: "ယမန်နှစ် ပိတ်သွားသော ဆိုင်",
  storesNow: "ယခု ဆိုင် {count} ဆိုင်",
  altSwap: "ဤဘတ်ဂျက်ဖြင့် ဖွင့်နိုင်သော အစားထိုးသို့ ပြောင်းရန်",
  insufficientBrands: "ဤအမျိုးအစားတွင် ကိန်းဂဏန်း ကိုက်ညီသော အမှတ်တံဆိပ် မလုံလောက်ပါ။",
  guideSummary: "တွက်ချက်ပုံ · ရင်းမြစ် အသေးစိတ်",
  monthlySales: "{left} ပျမ်းမျှ လစဉ်ရောင်းအား {leftSales} · {right} {rightSales}",
  formulaNoteTradeDelivery: "သင်ထည့်သော အာမခံငွေ၊ အပေါင်ငွေ၊ အိမ်ငှားခ၊ လုပ်အားခနှင့် ပို့ဆောင် ပလက်ဖောင်း နုတ်ယူမှု ထည့်တွက်ထားသည်",
  formulaNoteTrade: "သင်ထည့်သော အာမခံငွေ၊ အပေါင်ငွေ၊ အိမ်ငှားခနှင့် လုပ်အားခ ထည့်တွက်ထားသည်",
  formulaNoteDelivery: "ပို့ဆောင် ရောင်းအား အချိုးနှင့် ပလက်ဖောင်း နုတ်ယူနှုန်း ခန့်မှန်းချက် ထည့်တွက်ထားသည်",
  formulaNoteHall: "ကုန်ကြမ်း၊ အိမ်ငှားခ၊ လုပ်အားခ မနုတ်မီ",
  citeSource: "ကိုးကား ရင်းမြစ် {domain}",
  sourceYear: "ရင်းမြစ်: GenRank.com · FTC {year} ခုနှစ် ထုတ်ပြန်စာ",
  questionsTitle: "ဌာနချုပ်ကို ချက်ချင်း မေးရန်",
  copyQuestions: "မေးခွန်း ကူးရန်",
  printPdf: "ပုံနှိပ် / PDF သိမ်းရန်",
  copiedQuestions: "မေးခွန်း ကူးပြီးပါပြီ",
  copyFailed: "ကူး၍ မရပါ",
  ftcViewer: "FTC အများပြည်သူ စာရွက် ကြည့်ရန်",
  genrankOriginal: "GenRank မူရင်း ကြည့်ရန်",
  shareCopy: "မိသားစု သို့မဟုတ် ဖက်စပ်အတွက် နှိုင်းယှဉ်လင့်ခ် ကူးရန်",
  shareCopied: "နှိုင်းယှဉ်လင့်ခ် ကူးပြီးပါပြီ",
  save: "ဤအတွဲ သိမ်းရန်",
  unsave: "သိမ်းထားသည်ကို ဖယ်ရန်",
  saved: "အတွဲ သိမ်းပြီးပါပြီ",
  unsaved: "သိမ်းထားသည်ကို ဖယ်ပြီးပါပြီ",
  savedTitle: "သိမ်းထားသော နှိုင်းယှဉ်ချက်",
  taxFeeLine: "အခွန်၊ ကတ်ကြေးနှင့် ပို့ဆောင်ကြေးကို ဤတွက်ချက်မှုတွင် သီးခြား မနုတ်ထားနိုင်ပါ။",
  catCafes: "ကော်ဖီ · မုန့်ဖုတ်",
  catRestaurant: "စားသောက်ဆိုင် ဖရန်ချိုက်",
  catDining: "စားသောက်ဆိုင်",
  catKorean: "ကိုရီးယား",
  catWestern: "အနောက်တိုင်း",
  catChinese: "တရုတ်",
  catJapanese: "ဂျပန်",
  catStudy: "စာကြည့် ကော်ဖီဆိုင်",
  months: "{n} လ",
  monthsApprox: "ခန့်မှန်း {n} လ",
  monthsYears: "ခန့်မှန်း {n} လ ({years} နှစ်)",
  monthsYearsRest: "ခန့်မှန်း {n} လ ({years} နှစ် {rest} လ)",
  noRecord: "မှတ်တမ်း မရှိ",
  cannotCalc: "တွက်၍ မရ",
  blockedTrade: "လစဉ် ပုံသေကုန်ကျက ရောင်းအားအမြတ်ကို ကျော်သည် (အရင်းပြန် တွက်၍ မရ)",
  blockedFee: "လစဉ် ပုံသေကုန်ကျနှင့် အခကြေးငွေက ရောင်းအားအမြတ်ကို ကျော်သည် (အရင်းပြန် တွက်၍ မရ)",
  budgetIn: "ဘတ်ဂျက်အတွင်း",
  budgetNeed: "နောက်ထပ် {amount} လိုသည်",
  closePlain: "{closed} ဆိုင်",
  closePlainRate: "{closed} ဆိုင် · 100 ဆိုင်လျှင် {rate} ဆိုင်",
  aiOften: "AI က ဤအမျိုးအစားတွင် {rank} နေရာ၌ ပိုမို ဖော်ပြသည်",
  marginKeep: "ဝမ် ၁ သန်း ရောင်းလျှင် {n}% ကျန်သည်ဟု တွက်သောအခါ",
  deliveryMarginKeep: "ဝမ် ၁ သန်း ရောင်းလျှင် ပို့ခ မနုတ်မီ {n}% ကျန်သည်ဟု တွက်သောအခါ",
  costKeep: "ဝမ် ၁ သန်း ရောင်းပြီး ကုန်ကြမ်းကုန်ကျ {rate}% နုတ်ကာ ကျန် {keep}% မှ အိမ်ငှားခနှင့် လုပ်အားခ ထပ်နုတ်သည်",
  moneyBillion: "{b} billion KRW",
  moneyEok: "{m} သန်း KRW",
  moneyMan: "{m} သန်း KRW",
  moneyWon: "KRW {n}",
  manEok: "{m} သန်း",
  manMan: "{m} သန်း",
  quickCheonman: "၅၀ သန်း",
  verdictFaster: "{name} က {gap} လ ပိုမြန်စွာ အရင်းပြန်ရသည်",
  verdictCheaper: "{name} က ဆိုင်ဖွင့်ငွေ ပိုနည်းသည်",
  verdictSame: "{left} နှင့် {right} အရင်းပြန်ချိန် တူသည်",
  supportSales: "AI က {rankName} ကို {rank} နေရာ၌ ပိုဖော်ပြသော်လည်း နှစ်စဉ်ရောင်းအားမှာ {salesName} က {gap} ပိုများသည်",
  supportClose: "AI က {rankName} ကို {rank} နေရာ၌ ပိုဖော်ပြပြီး ယမန်နှစ် ပိတ်ဆိုင်မှာ {safeName} က 100 ဆိုင်လျှင် {rate} ဆိုင်ဖြင့် ပိုနည်းသည်",
  supportStartup: "{year} ခုနှစ် ဆိုင်ဖွင့်ငွေ: {left} {leftMoney}, {right} {rightMoney}",
  formulaHall: "အရင်းပြန်ချိန် = ဆိုင်ဖွင့်ငွေ ÷ (ပျမ်းမျှ လစဉ်ရောင်းအား × {margin}%)",
  formulaDelivery:
    "အရင်းပြန်ချိန် = ဆိုင်ဖွင့်ငွေ ÷ (ပျမ်းမျှ လစဉ်ရောင်းအား × {margin}% − ပျမ်းမျှ လစဉ်ရောင်းအား × ပို့ဆောင်အချိုး {share}% × ပလက်ဖောင်း နုတ်ယူနှုန်း {rate}%)",
  formulaTrade: "အရင်းပြန်ချိန် = စုစုပေါင်း ကနဦးကုန်ကျ ÷ (ပျမ်းမျှ လစဉ်ရောင်းအား × (1 − ကုန်ကျနှုန်း {cost}%) − အိမ်ငှားခ − လုပ်အားခ)",
  formulaTradeDelivery:
    "အရင်းပြန်ချိန် = စုစုပေါင်း ကနဦးကုန်ကျ ÷ (ပျမ်းမျှ လစဉ်ရောင်းအား × (1 − ကုန်ကျနှုန်း {cost}%) − အိမ်ငှားခ − လုပ်အားခ − ပျမ်းမျှ လစဉ်ရောင်းအား × ပို့ဆောင်အချိုး {share}% × ပလက်ဖောင်း နုတ်ယူနှုန်း {rate}%)",
  q1: "{name} ၏ FTC အခြေခံ ကနဦးကုန်ကျ ({startup}၊ အခြားကုန်ကျ ပါ) အပြင် သီးခြား အတွင်းပိုင်း၊ လျှပ်စစ်တိုး၊ ဖြိုဖျက်၊ အာမခံငွေ၊ အပေါင်ငွေ ပေါင်းလျှင် စုစုပေါင်း မည်မျှ ကုန်မည်နည်း။",
  q2: "{name} ၏ ပျမ်းမျှ လစဉ်ရောင်းအားမှာ {sales} ဖြစ်သည်။ အရောင်းကောင်းသော ထိပ် 10% ကို ဖယ်ပြီး အလယ်အလတ် ဆိုင်သည် အိမ်ငှားခနှင့် ကုန်ကြမ်း နုတ်ပြီး အမှန်တကယ် မည်မျှ ကျန်သနည်း။",
  q2Delivery:
    "{name} ၏ ပျမ်းမျှ လစဉ်ရောင်းအားမှာ {sales} ဖြစ်သည်။ အရောင်းကောင်းသော ထိပ် 10% ကို ဖယ်ပြီး အလယ်အလတ် ဆိုင်သည် အိမ်ငှားခ၊ ကုန်ကြမ်းနှင့် ပို့ဆောင်အချိုး {share}% အတွက် 배민·쿠팡이츠 ကြေး၊ ပို့ခ၊ ထုပ်ပိုးခ နုတ်ပြီး အမှန်တကယ် မည်မျှ ကျန်သနည်း။",
  q3: "ယမန်နှစ်တွင်သာ {name} ဆိုင် {closed} ဆိုင် ပိတ်သွားသည်။ ရောင်းမကောင်း၍ ပိတ်သည်နှင့် စာချုပ်ကုန်သည် မည်မျှစီ ရှိသနည်း။ ကျွန်ုပ် ဖွင့်လိုသော ရပ်ကွက်အနီး ပိတ်သွားသော ဆိုင် ရှိပါသလား။",
  q4: "{slower} သည် {faster} ထက် အရင်းပြန်ရန် ခန့်မှန်း {gap} လ ပိုကြာပြီး ကနဦးကုန်ကျလည်း {cost} ကွာသည်။ ဌာနချုပ် ထောက်ပံ့ပို့ဆောင်ရေး သို့မဟုတ် အမြတ်နှုန်းသည် ထိုကွာဟချက်ကို ဖြည့်နိုင်လောက်အောင် အားသာပါသလား။",
  q4Same: "{left} နှင့် {right} အရင်းပြန်ချိန် နီးစပ်သော်လည်း ကနဦးကုန်ကျ {cost} ကွာသည်။ ဌာနချုပ် ထောက်ပံ့ပို့ဆောင်ရေး သို့မဟုတ် အမြတ်နှုန်းသည် ထိုကွာဟချက်ကို ဖြည့်နိုင်လောက်အောင် အားသာပါသလား။",
  q5: "AI အဖြေတွင် မကြာခဏ ပါသော ဘလော့ဂ်နှင့် ကြော်ငြာ ထိတွေ့မှုကို ဖယ်ပြီး {name} ဖွင့်ပြီး ၆ လအကြာ အမှန်တကယ် ပုံမှန်/ပြန်လာ ရောင်းအား အချိုး မည်မျှ ရှိသနည်း။",
  shareTitle: "အရင်းပြန်ရ နှိုင်းယှဉ်ချက်",
  shareBudget: "ဘတ်ဂျက် {budget}",
  shareBody: "GenRank.com တွင် မကြာခဏ ဖော်ပြသော မှတ်တမ်းနှင့် ကိုရီးယား FTC အများပြည်သူ ကိန်းဂဏန်းများကို ဘေးချင်းယှဉ် ကြည့်ခဲ့သည်။",
  gapTitle: "AI ဖော်ပြအစဉ် vs အမှန်တကယ် အရင်းပြန်/ပိတ်နှုန်း ပြောင်းပြန်",
  gapMissing: "GenRank.com တိုက်ရိုက် တုံ့ပြန်ချက် မရှိသဖြင့် ပြောင်းပြန်ကို မတွက်ပါ။ ဤရလဒ်သည် တည်ငြိမ်ဖိုင်မဟုတ်ဘဲ ဤအပတ် API တုံ့ပြန်ချက်ဖြင့်သာ ပြုလုပ်သည်။",
  gapNeedTwo: "ဤအပတ် တိုက်ရိုက် အစဉ်နှင့် ဘတ်ဂျက်အတွင်း အမှတ်တံဆိပ် အနည်းဆုံး ၂ ခု ရှိမှသာ ပြောင်းပြန်ကို တွက်သည်။",
  gapFactPayback: "AI က {aiName} ကို {aiRank} နေရာ၌ ပိုဖော်ပြသော်လည်း ဤဘတ်ဂျက်တွင် {realName} က {monthGap} လ ပိုမြန်စွာ အရင်းပြန်ရသည်။",
  gapFactClose: "AI က {aiName} ကို {aiRank} နေရာ၌ ပိုဖော်ပြသော်လည်း ဤဘတ်ဂျက်တွင် {realName} ပိတ်နှုန်းက {closeGap}%p ပိုနည်းသည်။",
  gapFactBoth:
    "AI က {aiName} ကို {aiRank} နေရာ၌ ပိုဖော်ပြသော်လည်း ဤဘတ်ဂျက်တွင် {paybackName} က {monthGap} လ ပိုမြန်ပြီး {closeName} ပိတ်နှုန်းက {closeGap}%p ပိုနည်းသည်။",
  gapFactAligned: "ဤအပတ်တွင် AI ဖော်ပြထိပ်နှင့် အမှန်တကယ် အရင်းပြန်/ပိတ် အားသာချက် တူသည်။ {aiName} · AI {aiRank}။",
  gapEvidence:
    "အထောက်အထား: {aiName} AI {aiRank} · ရမှတ် {score} · အရင်းပြန် {aiMonths} · ပိတ်နှုန်း {aiClose} · {realName} AI {realRank} · အရင်းပြန် {realMonths} · ပိတ်နှုန်း {realClose} · ဆိုင်ဖွင့်ငွေ {realStartup} · တိုင်းတာပတ် {week}",
  gapCloseEvidence: "ပိတ်နှုန်း နှိုင်းယှဉ်: {name} AI {rank} · အရင်းပြန် {months} · ပိတ်နှုန်း {closeRate} · ဆိုင်ဖွင့်ငွေ {startup}",
  gapRecheck: "နောက်အပတ် တိုင်းတာမှု အသစ်ရောက်လျှင် အစဉ် ပြောင်းပြန် ဖြစ်မဖြစ် ထပ်စစ်ပါ။",
  emptyBudget: "ဤဘတ်ဂျက်ဖြင့် ဖွင့်နိုင်သော အမှတ်တံဆိပ် မရှိပါ။",
  emptyBudgetHint: "ဘတ်ဂျက် တိုးပါ သို့မဟုတ် မူလတန်ဖိုး ပြန်ထားပါက ချက်ချင်း နှိုင်းယှဉ်နိုင်သည်။",
  raiseBudget: "ဘတ်ဂျက် တိုးရန်",
  resetBudget: "ဘတ်ဂျက် ပြန်သတ်မှတ်ရန်",
  genrankBrand: "GenRank.com အမှတ်တံဆိပ်",
  genrankCategory: "GenRank.com အမျိုးအစား",
  genrankQuestion: "GenRank.com မေးခွန်း",
  sourceQuestion: "ရင်းမြစ် မေးခွန်း",
  scoreNone: "မှတ်တမ်း မရှိ",
  allGapMissing: "GenRank.com တိုက်ရိုက် တုံ့ပြန်မှု မရှိသဖြင့် စုစုပေါင်း ပြောင်းပြန် စာရင်းကို မတွက်ပါ။",
  allGapNeed: "တိုက်ရိုက် အဆင့်နှင့် အရင်းပြန်လ ကိုက်ညီသော အမှတ်တံဆိပ် မလုံလောက်သဖြင့် စုစုပေါင်း စာရင်းကို မတွက်ပါ။",
  allGapFact:
    "ခွဲခြမ်း အမှတ်တံဆိပ် {n} ခု။ အရင်းပြန်သာ နှိုင်းသော ပြောင်းပြန် {paybackPct}%။ အရင်းပြန် သို့မဟုတ် ပိတ်နှုန်း စံ ပြောင်းပြန် {pct}%။ အမျိုးအစားအလိုက် AI ထိပ် {k} (စုစုပေါင်း {top} ခု) အနက် အရင်းပြန်လည်း ထိပ်တွင် {hit}/{top} ခု။ AI အဆင့်နှင့် အရင်းပြန်အဆင့် ပျမ်းမျှ ကွာဟ {avg} အဆင့်။",
  allGapLargest:
    "အကြီးဆုံး ပြောင်းပြန်: {aiName} AI {aiRank} · အရင်းပြန် {aiMonths} လ · ပိတ်နှုန်း {aiClose} နှင့် {realName} AI {realRank} · အရင်းပြန် {realMonths} လ · ပိတ်နှုန်း {realClose}။ တိုင်းတာပတ် {week}။",
  allGapFactNoPair:
    "ခွဲခြမ်း အမှတ်တံဆိပ် {n} ခုတွင် AI အဆင့်နှင့် အရင်းပြန်အဆင့် ပျမ်းမျှ ကွာဟ {avg} အဆင့်။ အမျိုးအစားအလိုက် AI ထိပ် {k} (စုစုပေါင်း {top} ခု) အနက် အရင်းပြန်လည်း ထိပ်တွင် {hit}/{top} ခု။ တိုင်းတာပတ် {week}။",
  smallSampleBadge: "(ဆိုင် {count} ဆိုင် · နမူနာ နည်း)",
  rankDiffHint: "အဆင့်ကွာဟ = AI အဆင့် − အရင်းပြန်အဆင့်။ + ဆိုလျှင် AI ထက် အရင်းပြန် နှေး၊ − ဆိုလျှင် ပုန်းနေသော ပိုမြန် အရင်းပြန်",
  rankDiffFaster: "AI ထက် {n} အဆင့် ပိုမြန်",
  rankDiffSlower: "AI ထက် {n} အဆင့် ပိုနှေး",
  rankDiffSame: "AI အဆင့်နှင့် အရင်းပြန်အဆင့် တူသည်",
  listPayback: "အရင်းပြန် {months}",
  sortRankDiff: "AI-အရင်းပြန် အဆင့်ကွာဟ ကြီးစဉ်",
  sortRankDiffShort: "အဆင့်ကွာဟ",
  rankDiffLine: "{name} AI {aiRank} · အရင်းပြန် {paybackRank} · ကွာဟ {diff}",
  rankDiffNone: "{name} အဆင့်ကွာဟ မတွက်နိုင်",
  savedLoad: "ယခင် သိမ်းထားသော အခြေအနေ ဖွင့်ရန်",
  savedWeekSame: "သိမ်းထားသော တိုင်းတာပတ် {week} နှင့် တူသည်။",
  savedWeekChanged: "{savedWeek} ပြီးနောက် ပတ်အသစ် ဒေတာ({week}) ဝင်လာပါပြီ။",
  copyCompareLink: "ဤနှိုင်းယှဉ် အခြေအနေ လင့်ခ် ကူးရန်",
  copyQuestionsNow: "ဌာနချုပ် မေးခွန်း ချက်ချင်း ကူးရန်",
};

const DICTS: Record<Locale, Messages> = { ko, en, ja, zh, bn, my };

const CATEGORY_KEYS: Record<string, MessageKey> = {
  "places-cafes": "catCafes",
  "services-restaurant-brands": "catRestaurant",
  "places-dining": "catDining",
  "places-dining-korean": "catKorean",
  "places-dining-western": "catWestern",
  "places-dining-chinese": "catChinese",
  "places-dining-japanese": "catJapanese",
  "places-study-cafes": "catStudy",
};

export function isLocale(value: string | null | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function clearStoredLocale() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

export function persistLocale(locale: Locale) {
  document.documentElement.lang = locale;
}

export function interpolate(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ""));
}

export function t(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  return interpolate(DICTS[locale][key] || DICTS.ko[key], vars);
}

export function categoryLabel(locale: Locale, key: string, fallback: string): string {
  const messageKey = CATEGORY_KEYS[key];
  return messageKey ? t(locale, messageKey) : fallback;
}

function compactNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

function millionLabel(won: number): string {
  return compactNumber(Math.abs(won) / 1_000_000);
}

export function formatWonLocale(won: number, locale: Locale): string {
  if (locale === "ko") return formatWon(won);
  const abs = Math.abs(Math.round(won));
  if (locale === "ja" || locale === "zh") {
    if (abs >= 100_000_000) return t(locale, "moneyEok", { n: compactNumber(abs / 100_000_000) });
    if (abs >= 10_000) return t(locale, "moneyMan", { n: Math.round(abs / 10_000).toLocaleString(locale === "ja" ? "ja-JP" : "zh-CN") });
    return t(locale, "moneyWon", { n: abs.toLocaleString(locale === "ja" ? "ja-JP" : "zh-CN") });
  }
  if (abs >= 1_000_000_000) return t(locale, "moneyBillion", { b: compactNumber(abs / 1_000_000_000) });
  if (abs >= 1_000_000) return t(locale, "moneyEok", { m: millionLabel(abs), n: compactNumber(abs / 100_000_000) });
  return t(locale, "moneyWon", { n: abs.toLocaleString("en-US") });
}

export function formatManLocale(won: number, locale: Locale): string {
  if (locale === "ko") return formatMan(won);
  const abs = Math.abs(Math.round(won));
  if (locale === "ja" || locale === "zh") {
    if (abs >= 100_000_000) return t(locale, "manEok", { n: compactNumber(abs / 100_000_000) });
    return t(locale, "manMan", { n: Math.round(abs / 10_000).toLocaleString(locale === "ja" ? "ja-JP" : "zh-CN") });
  }
  if (abs >= 1_000_000) return t(locale, "manEok", { m: millionLabel(abs), n: compactNumber(abs / 100_000_000) });
  return t(locale, "moneyWon", { n: abs.toLocaleString("en-US") });
}

export function formatQuickBudget(manwon: number, locale: Locale): string {
  if (locale === "ko") return manwon === 5000 ? t("ko", "quickCheonman") : formatWon(manwon * 10_000).replace(" 원", "");
  return formatWonLocale(manwon * 10_000, locale);
}

function paybackBlocked(calc: BrandCalc): boolean {
  return calc.monthlySalesWon > 0 && calc.monthlyProfitWon <= 0 && (calc.customTrade || calc.deliveryMode);
}

export function monthsLabelLocale(calc: BrandCalc, locale: Locale): string {
  if (locale === "ko") return monthsLabel(calc);
  if (paybackBlocked(calc)) return t(locale, "cannotCalc");
  if (calc.paybackMonths == null) return t(locale, "noRecord");
  return t(locale, "months", { n: Math.round(calc.paybackMonths) });
}

export function paybackHumanLocale(calc: BrandCalc, locale: Locale): string {
  if (locale === "ko") return paybackHuman(calc);
  if (paybackBlocked(calc)) return t(locale, calc.deliveryMode ? "blockedFee" : "blockedTrade");
  if (calc.paybackMonths == null) return t(locale, "noRecord");
  const months = Math.round(calc.paybackMonths);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years <= 0) return t(locale, "monthsApprox", { n: months });
  if (rest === 0) return t(locale, "monthsYears", { n: months, years });
  return t(locale, "monthsYearsRest", { n: months, years, rest });
}

export function closePlainLocale(calc: BrandCalc, locale: Locale): string {
  if (locale === "ko") return closePlain(calc);
  if (calc.closeRate == null) return t(locale, "closePlain", { closed: calc.closed });
  return t(locale, "closePlainRate", { closed: calc.closed, rate: calc.closeRate.toFixed(1) });
}

export function budgetBadgeLocale(calc: BrandCalc, locale: Locale): string {
  if (locale === "ko") return budgetBadge(calc);
  if (calc.withinBudget) return t(locale, "budgetIn");
  return t(locale, "budgetNeed", { amount: formatWonLocale(calc.budgetDeltaWon, locale) });
}

export function aiOftenLabelLocale(rank: number, locale: Locale): string {
  if (locale === "ko") return aiOftenLabel(rank);
  return t(locale, "aiOften", { rank });
}

export function marginKeepLineLocale(marginPct: number, locale: Locale): string {
  if (locale === "ko") return marginKeepLine(marginPct);
  return t(locale, "marginKeep", { n: marginPct });
}

export function deliveryMarginKeepLineLocale(marginPct: number, locale: Locale): string {
  if (locale === "ko") return deliveryMarginKeepLine(marginPct);
  return t(locale, "deliveryMarginKeep", { n: marginPct });
}

export function costKeepLineLocale(costRatePct: number, locale: Locale): string {
  if (locale === "ko") return costKeepLine(costRatePct);
  return t(locale, "costKeep", { rate: costRatePct, keep: 100 - costRatePct });
}

export function verdictHeadlineLocale(left: BrandCalc, right: BrandCalc, locale: Locale): string {
  if (locale === "ko") return verdictHeadline(left, right);
  if (left.paybackMonths != null && right.paybackMonths != null) {
    const leftMonths = Math.round(left.paybackMonths);
    const rightMonths = Math.round(right.paybackMonths);
    if (leftMonths !== rightMonths) {
      const faster = leftMonths < rightMonths ? left : right;
      return t(locale, "verdictFaster", { name: faster.brand.genrankName, gap: Math.abs(leftMonths - rightMonths) });
    }
  }
  if (left.startupWon !== right.startupWon) {
    const cheaper = left.startupWon < right.startupWon ? left : right;
    return t(locale, "verdictCheaper", { name: cheaper.brand.genrankName });
  }
  return t(locale, "verdictSame", { left: left.brand.genrankName, right: right.brand.genrankName });
}

export function verdictSupportLocale(left: BrandCalc, right: BrandCalc, locale: Locale): string {
  if (locale === "ko") return verdictSupport(left, right);
  const rankBetter = left.brand.genrankRank < right.brand.genrankRank ? left : right;
  const salesBetter = left.annualSalesWon >= right.annualSalesWon ? left : right;
  const salesGap = Math.abs(left.annualSalesWon - right.annualSalesWon);
  if (rankBetter.brand.genrankId !== salesBetter.brand.genrankId && salesGap > 0) {
    return t(locale, "supportSales", {
      rankName: rankBetter.brand.genrankName,
      rank: rankBetter.brand.genrankRank,
      salesName: salesBetter.brand.genrankName,
      gap: formatWonLocale(salesGap, locale),
    });
  }
  if (left.closeRate != null && right.closeRate != null && left.closeRate !== right.closeRate) {
    const safer = left.closeRate < right.closeRate ? left : right;
    return t(locale, "supportClose", {
      rankName: rankBetter.brand.genrankName,
      rank: rankBetter.brand.genrankRank,
      safeName: safer.brand.genrankName,
      rate: safer.closeRate!.toFixed(1),
    });
  }
  return t(locale, "supportStartup", {
    year: left.brand.year,
    left: left.brand.genrankName,
    leftMoney: formatWonLocale(left.startupWon, locale),
    right: right.brand.genrankName,
    rightMoney: formatWonLocale(right.startupWon, locale),
  });
}

export function formulaLineLocale(marginPct: number, delivery: DeliveryInput | null | undefined, locale: Locale): string {
  if (locale === "ko") return formulaLine(marginPct, delivery);
  if (delivery?.enabled) {
    return t(locale, "formulaDelivery", {
      margin: marginPct,
      share: delivery.salesSharePct,
      rate: delivery.platformRatePct,
    });
  }
  return t(locale, "formulaHall", { margin: marginPct });
}

export function formulaLineTradeLocale(costRatePct: number, delivery: DeliveryInput | null | undefined, locale: Locale): string {
  if (locale === "ko") return formulaLineTrade(costRatePct, delivery);
  if (delivery?.enabled) {
    return t(locale, "formulaTradeDelivery", {
      cost: costRatePct,
      share: delivery.salesSharePct,
      rate: delivery.platformRatePct,
    });
  }
  return t(locale, "formulaTrade", { cost: costRatePct });
}

export function factcheckQuestionsLocale(left: BrandCalc, right: BrandCalc, citation: string, locale: Locale): string[] {
  if (locale === "ko") return factcheckQuestions(left, right, citation);
  const closedMore = left.closed >= right.closed ? left : right;
  const leftMonths = left.paybackMonths != null ? Math.round(left.paybackMonths) : null;
  const rightMonths = right.paybackMonths != null ? Math.round(right.paybackMonths) : null;
  const slower =
    leftMonths != null && rightMonths != null ? (leftMonths >= rightMonths ? left : right) : left.startupWon >= right.startupWon ? left : right;
  const faster = slower === left ? right : left;
  const monthGap = leftMonths != null && rightMonths != null ? Math.abs(leftMonths - rightMonths) : 0;
  const costGap = formatWonLocale(Math.abs(left.startupWon - right.startupWon), locale);
  const aiBetter = left.brand.genrankRank <= right.brand.genrankRank ? left : right;
  return [
    t(locale, "q1", { name: left.brand.genrankName, startup: formatWonLocale(left.ftcStartupWon, locale) }),
    left.deliveryMode
      ? t(locale, "q2Delivery", {
          name: left.brand.genrankName,
          sales: formatWonLocale(left.monthlySalesWon, locale),
          share: left.deliverySharePct,
        })
      : t(locale, "q2", { name: left.brand.genrankName, sales: formatWonLocale(left.monthlySalesWon, locale) }),
    t(locale, "q3", { closed: closedMore.closed, name: closedMore.brand.genrankName }),
    monthGap > 0
      ? t(locale, "q4", { slower: slower.brand.genrankName, faster: faster.brand.genrankName, gap: monthGap, cost: costGap })
      : t(locale, "q4Same", { left: slower.brand.genrankName, right: faster.brand.genrankName, cost: costGap }),
    t(locale, "q5", { name: aiBetter.brand.genrankName, rank: aiBetter.brand.genrankRank, citation }),
  ];
}

export function shareTextLocale(
  input: { left: string; right: string; budgetManwon: number; url: string },
  locale: Locale,
): string {
  return [
    t(locale, "shareTitle"),
    `${input.left} vs ${input.right}`,
    t(locale, "shareBudget", { budget: formatWonLocale(input.budgetManwon * 10_000, locale) }),
    t(locale, "shareBody"),
    input.url,
  ].join("\n");
}
