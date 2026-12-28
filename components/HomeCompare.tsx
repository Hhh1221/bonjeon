"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bookmark, ClipboardCopy, ExternalLink, Printer } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import {
  BUDGET_MIN_MANWON,
  BUDGET_QUICK_MANWON,
  BUDGET_STEP_MANWON,
  budgetMaxManwon,
  budgetOpenBrands,
  calcBrand,
  clampBudgetManwon,
  combinedPlatformRatePct,
  hasTradeInput,
  pickBudgetAlternative,
  type BrandCalc,
  type DeliveryInput,
  type TradeInput,
} from "@/lib/bonjeon";
import { FTC_CATEGORIES, isSmallSample, type FtcBrand } from "@/lib/ftc";
import {
  aiOftenLabelLocale,
  budgetBadgeLocale,
  categoryLabel,
  closePlainLocale,
  costKeepLineLocale,
  deliveryMarginKeepLineLocale,
  factcheckQuestionsLocale,
  formatManLocale,
  formatQuickBudget,
  formatWonLocale,
  formulaLineLocale,
  formulaLineTradeLocale,
  marginKeepLineLocale,
  monthsLabelLocale,
  paybackHumanLocale,
  verdictHeadlineLocale,
  verdictSupportLocale,
} from "@/lib/i18n";
import { readSavedCompares, toggleSavedCompare, type SavedCompare } from "@/lib/savedCompare";
import { categoryRankDiffs, findRankPaybackGap, type AllGapStats, type LiveCategoryRankings } from "@/lib/rankGap";
import { readLastCondition, writeLastCondition, type LastCondition } from "@/lib/lastCondition";
import { KNOWN_QUESTIONS } from "@/lib/questions";
import {
  brandPath,
  comparePath,
  ftcViewerUrl,
  GENRANK_LINK,
  genrankBrandUrl,
  genrankCategoryUrl,
  genrankQuestionUrl,
  siteUrl,
} from "@/lib/urls";

const MARGINS = [10, 15, 20, 25];
const DELIVERY_MARGINS = [20, 25, 30, 35];
const COST_RATES = [40, 50, 60];
const DELIVERY_SHARES = [50, 70, 100];
const PLATFORM_PRESETS = [15, 20, 25];
const DEFAULT_PLATFORM_RATE = 20;
const DEFAULT_BAEMIN_SHARE = 50;

function parseManwonInput(value: string): number {
  const next = Number(value.replace(/[^\d]/g, ""));
  return Number.isFinite(next) && next > 0 ? next : 0;
}

function parsePctInput(value: string): number {
  const next = Number(value.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(next) || next < 0) return 0;
  return Math.min(100, next);
}

type BudgetSort = "payback" | "startup" | "close" | "rankDiff";

function budgetSortValue(calc: BrandCalc, sort: BudgetSort, rankDiffById: Record<string, number | null>): number | null {
  if (sort === "payback") return calc.paybackMonths;
  if (sort === "startup") return calc.startupWon > 0 ? calc.startupWon : null;
  if (sort === "rankDiff") {
    const diff = rankDiffById[calc.brand.genrankId];
    return diff == null ? null : -Math.abs(diff);
  }
  return calc.closeRate;
}

function sortBudgetBrands(items: BrandCalc[], sort: BudgetSort, rankDiffById: Record<string, number | null> = {}): BrandCalc[] {
  return [...items].sort((a, b) => {
    const av = budgetSortValue(a, sort, rankDiffById);
    const bv = budgetSortValue(b, sort, rankDiffById);
    if (av == null && bv == null) return a.brand.genrankRank - b.brand.genrankRank;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (av !== bv) return av - bv;
    return a.brand.genrankRank - b.brand.genrankRank;
  });
}

function pickDefault(list: FtcBrand[], prefer: string[], fallbackIndex: number): FtcBrand {
  for (const name of prefer) {
    const hit = list.find((brand) => brand.genrankName === name);
    if (hit) return hit;
  }
  return list[Math.min(fallbackIndex, Math.max(list.length - 1, 0))];
}

function barWidth(value: number, max: number): string {
  if (max <= 0) return "8%";
  return `${Math.max(8, Math.round((value / max) * 100))}%`;
}

function MetricRow({
  title,
  hint,
  kind,
  left,
  right,
  leftValue,
  rightValue,
  leftNote,
  rightNote,
  max,
}: {
  title: string;
  hint?: string;
  kind: "payback" | "startup" | "close";
  left: BrandCalc;
  right: BrandCalc;
  leftValue: string;
  rightValue: string;
  leftNote?: ReactNode;
  rightNote?: ReactNode;
  max: number;
}) {
  const leftNum = kind === "payback" ? left.paybackMonths || 0 : kind === "startup" ? left.startupWon : left.closed;
  const rightNum = kind === "payback" ? right.paybackMonths || 0 : kind === "startup" ? right.startupWon : right.closed;
  return (
    <div className="metric-block">
      <p className="kicker">{title}</p>
      {hint ? <p className="muted metric-hint">{hint}</p> : null}
      <div className="metric-side">
        <div className="metric-meta">
          <span>{left.brand.genrankName}</span>
          <strong className="tabular">{leftValue}</strong>
        </div>
        <div className="bar-track">
          <span className="bar-fill" style={{ width: barWidth(leftNum, max) }} />
        </div>
        {leftNote}
      </div>
      <div className="metric-side">
        <div className="metric-meta">
          <span>{right.brand.genrankName}</span>
          <strong className="tabular">{rightValue}</strong>
        </div>
        <div className="bar-track">
          <span className="bar-fill alt" style={{ width: barWidth(rightNum, max) }} />
        </div>
        {rightNote}
      </div>
    </div>
  );
}

export function HomeCompare({
  brands,
  citations,
  liveRankings,
  allGapStats,
  currentWeekStart,
  editionLabel,
  year,
  initialBudget,
  initialCat,
  initialA,
  initialB,
  initialMargin,
}: {
  brands: FtcBrand[];
  citations: Record<string, string[]>;
  liveRankings: Record<string, LiveCategoryRankings>;
  allGapStats: AllGapStats;
  currentWeekStart: string;
  editionLabel: string;
  year: number;
  initialBudget: number;
  initialCat: string;
  initialA?: string;
  initialB?: string;
  initialMargin: number;
}) {
  const { locale, t } = useLocale();
  const fallbackCat = FTC_CATEGORIES[0]?.key || "places-cafes";
  const budgetMax = budgetMaxManwon(brands);
  const [budget, setBudget] = useState(clampBudgetManwon(initialBudget, budgetMax));
  const [cat, setCat] = useState(FTC_CATEGORIES.some((item) => item.key === initialCat) ? initialCat : fallbackCat);
  const list = useMemo(() => brands.filter((brand) => brand.categoryKey === cat), [brands, cat]);
  const [leftId, setLeftId] = useState(initialA || "");
  const [rightId, setRightId] = useState(initialB || "");
  const [hallMargin, setHallMargin] = useState(MARGINS.includes(initialMargin) ? initialMargin : 15);
  const [deliveryMargin, setDeliveryMargin] = useState(25);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState<SavedCompare[]>([]);
  const [kept, setKept] = useState(false);
  const [budgetSort, setBudgetSort] = useState<BudgetSort>("payback");
  const [showAllBudget, setShowAllBudget] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [extraStartupInput, setExtraStartupInput] = useState("");
  const [rentInput, setRentInput] = useState("");
  const [laborInput, setLaborInput] = useState("");
  const [costRate, setCostRate] = useState(50);
  const [deliveryMode, setDeliveryMode] = useState(false);
  const [deliveryShare, setDeliveryShare] = useState(70);
  const [platformRate, setPlatformRate] = useState(DEFAULT_PLATFORM_RATE);
  const [deliveryDetailOpen, setDeliveryDetailOpen] = useState(false);
  const [baeminShareInput, setBaeminShareInput] = useState(String(DEFAULT_BAEMIN_SHARE));
  const [baeminRateInput, setBaeminRateInput] = useState(String(DEFAULT_PLATFORM_RATE));
  const [coupangRateInput, setCoupangRateInput] = useState(String(DEFAULT_PLATFORM_RATE));
  const [restorable, setRestorable] = useState<LastCondition | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const sortOptions: { key: BudgetSort; label: string; short: string }[] = [
    { key: "payback", label: t("sortPayback"), short: t("sortPaybackShort") },
    { key: "startup", label: t("sortCost"), short: t("sortCostShort") },
    { key: "close", label: t("sortClose"), short: t("sortCloseShort") },
    { key: "rankDiff", label: t("sortRankDiff"), short: t("sortRankDiffShort") },
  ];

  useEffect(() => {
    setSaved(readSavedCompares());
    setRestorable(readLastCondition());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const leftPref = cat === "places-cafes" ? ["메가커피"] : cat === "services-restaurant-brands" ? ["맘스터치"] : [];
  const rightPref = cat === "places-cafes" ? ["컴포즈커피"] : cat === "services-restaurant-brands" ? ["버거킹"] : [];
  const left = list.find((brand) => brand.genrankId === leftId || brand.genrankSlug === leftId) || pickDefault(list, leftPref, 0);
  const right =
    list.find((brand) => (brand.genrankId === rightId || brand.genrankSlug === rightId) && brand.genrankId !== left?.genrankId) ||
    pickDefault(
      list.filter((brand) => brand.genrankId !== left?.genrankId),
      rightPref,
      0,
    );
  const trade: TradeInput = useMemo(
    () => ({
      extraStartupManwon: parseManwonInput(extraStartupInput),
      rentManwon: parseManwonInput(rentInput),
      laborManwon: parseManwonInput(laborInput),
      costRatePct: costRate,
    }),
    [extraStartupInput, rentInput, laborInput, costRate],
  );
  const customTrade = hasTradeInput(trade);
  const margin = deliveryMode && !customTrade ? deliveryMargin : hallMargin;
  const baeminSharePct = parsePctInput(baeminShareInput);
  const coupangSharePct = Math.max(0, 100 - baeminSharePct);
  const delivery: DeliveryInput = useMemo(
    () => ({
      enabled: deliveryMode,
      salesSharePct: deliveryShare,
      platformRatePct: deliveryDetailOpen
        ? combinedPlatformRatePct(baeminSharePct, parsePctInput(baeminRateInput), coupangSharePct, parsePctInput(coupangRateInput))
        : platformRate,
    }),
    [deliveryMode, deliveryShare, deliveryDetailOpen, baeminSharePct, baeminRateInput, coupangSharePct, coupangRateInput, platformRate],
  );
  const leftCalc = left ? calcBrand(left, budget, margin, trade, delivery) : null;
  const rightCalc = right ? calcBrand(right, budget, margin, trade, delivery) : null;
  const cites = citations[cat] || [];
  const live = liveRankings[cat];
  const sourceQuestion = KNOWN_QUESTIONS.find((item) => item.categoryKey === cat && item.text) || KNOWN_QUESTIONS.find((item) => item.categoryKey === cat);
  const gap = findRankPaybackGap({
    brands: list,
    live,
    budgetManwon: budget,
    marginPct: margin,
    trade,
    delivery,
  });
  function liveFor(brand: FtcBrand) {
    return live?.rankings.find((row) => row.id === brand.genrankId || (row.slug && row.slug === brand.genrankSlug) || row.name === brand.genrankName);
  }
  function brandGenrankHref(brand: FtcBrand) {
    const hit = liveFor(brand);
    return genrankBrandUrl(hit?.slug || brand.genrankSlug || brand.genrankId, hit?.url);
  }
  const questions = leftCalc && rightCalc ? factcheckQuestionsLocale(leftCalc, rightCalc, cites[0] || "GenRank.com", locale) : [];
  const href = comparePath({
    budgetManwon: budget,
    categoryKey: cat,
    leftId: left?.genrankId,
    rightId: right?.genrankId,
    marginPct: hallMargin,
  });
  const saveId = `${cat}|${left?.genrankId}|${right?.genrankId}|${budget}|${hallMargin}`;
  const openBrands = budgetOpenBrands(list, budget, margin, trade, delivery);
  const withinBudgetBrands = useMemo(
    () => list.map((brand) => calcBrand(brand, budget, margin, trade, delivery)).filter((calc) => calc.withinBudget),
    [list, budget, margin, trade, delivery],
  );
  const rankDiffs = useMemo(
    () => categoryRankDiffs({ brands: list, live, budgetManwon: budget, marginPct: margin, trade, delivery }),
    [list, live, budget, margin, trade, delivery],
  );
  const rankDiffById = useMemo(
    () => Object.fromEntries(rankDiffs.map((item) => [item.brandId, item.rankDiff])) as Record<string, number | null>,
    [rankDiffs],
  );
  const rankDiffMap = useMemo(() => Object.fromEntries(rankDiffs.map((item) => [item.brandId, item])), [rankDiffs]);
  const sortedBudgetBrands = useMemo(
    () => sortBudgetBrands(withinBudgetBrands, budgetSort, rankDiffById),
    [withinBudgetBrands, budgetSort, rankDiffById],
  );
  const visibleBudgetBrands = showAllBudget ? sortedBudgetBrands : sortedBudgetBrands.slice(0, 3);
  const sortLabel = sortOptions.find((item) => item.key === budgetSort)?.label || t("sortPayback");
  const budgetOpenText =
    sortedBudgetBrands.length === 0
      ? t("emptyBudget")
      : sortedBudgetBrands.length > 3 && !showAllBudget
        ? t("budgetOpenTop", { count: sortedBudgetBrands.length, sort: sortLabel })
        : t("budgetOpenAll", { count: sortedBudgetBrands.length, sort: sortLabel });

  useEffect(() => {
    setKept(readSavedCompares().some((item) => item.id === saveId));
  }, [saveId]);

  useEffect(() => {
    window.history.replaceState(null, "", href);
  }, [href]);

  useEffect(() => {
    if (!hydrated || !left || !right) return;
    const next: LastCondition = {
      budget,
      cat,
      leftId: left.genrankId,
      rightId: right.genrankId,
      hallMargin,
      deliveryMode,
      deliveryShare,
      platformRate,
      extraStartupInput,
      rentInput,
      laborInput,
      costRate,
      weekStart: currentWeekStart,
      savedAt: Date.now(),
    };
    writeLastCondition(next);
  }, [
    hydrated,
    budget,
    cat,
    left,
    right,
    hallMargin,
    deliveryMode,
    deliveryShare,
    platformRate,
    extraStartupInput,
    rentInput,
    laborInput,
    costRate,
    currentWeekStart,
  ]);

  useEffect(() => {
    setShowAllBudget(false);
  }, [budget, cat, margin, deliveryMargin, costRate, extraStartupInput, rentInput, laborInput, deliveryMode, deliveryShare, platformRate, deliveryDetailOpen, baeminShareInput, baeminRateInput, coupangRateInput]);

  const chips = [
    { cat: "places-cafes", a: "메가커피", b: "컴포즈커피" },
    { cat: "services-restaurant-brands", a: "맘스터치", b: "버거킹" },
    { cat: "services-restaurant-brands", a: "BBQ", b: "bhc" },
  ]
    .map((chip) => {
      const pool = brands.filter((brand) => brand.categoryKey === chip.cat);
      const a = pool.find((brand) => brand.genrankName === chip.a);
      const b = pool.find((brand) => brand.genrankName === chip.b);
      return a && b ? { ...chip, left: a, right: b } : null;
    })
    .filter((item): item is { cat: string; a: string; b: string; left: FtcBrand; right: FtcBrand } => Boolean(item));

  async function copy(text: string, ok: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(ok);
      return;
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand("copy");
      area.remove();
      setToast(copied ? ok : t("copyFailed"));
    }
  }

  function changeCat(next: string) {
    setCat(next);
    setLeftId("");
    setRightId("");
  }

  function applyLastCondition(item: LastCondition) {
    setBudget(clampBudgetManwon(item.budget, budgetMax));
    setCat(FTC_CATEGORIES.some((row) => row.key === item.cat) ? item.cat : fallbackCat);
    setLeftId(item.leftId);
    setRightId(item.rightId);
    setHallMargin(MARGINS.includes(item.hallMargin) ? item.hallMargin : 15);
    setDeliveryMode(Boolean(item.deliveryMode));
    setDeliveryShare(item.deliveryShare || 70);
    setPlatformRate(item.platformRate || DEFAULT_PLATFORM_RATE);
    setExtraStartupInput(item.extraStartupInput || "");
    setRentInput(item.rentInput || "");
    setLaborInput(item.laborInput || "");
    setCostRate(item.costRate || 50);
    if (item.extraStartupInput || item.rentInput || item.laborInput) setTradeOpen(true);
  }

  function compareQuick(brand: FtcBrand) {
    const partner =
      sortedBudgetBrands.find((item) => item.brand.genrankId !== brand.genrankId)?.brand ||
      list.find((item) => item.genrankId !== brand.genrankId);
    setCat(brand.categoryKey);
    setLeftId(brand.genrankId);
    setRightId(partner?.genrankId || "");
  }

  if (!left || !right || !leftCalc || !rightCalc) {
    return (
      <main className="wrap">
        <p className="muted">{t("insufficientBrands")}</p>
      </main>
    );
  }

  const leftDiff = rankDiffMap[left.genrankId];
  const rightDiff = rankDiffMap[right.genrankId];
  const paybackMax = Math.max(leftCalc.paybackMonths || 0, rightCalc.paybackMonths || 0, 1);
  const startupMax = Math.max(leftCalc.startupWon, rightCalc.startupWon, 1);
  const closeMax = Math.max(leftCalc.closed, rightCalc.closed, 1);

  function swapToBudgetAlternative(side: "left" | "right") {
    if (side === "left") {
      const alt = pickBudgetAlternative(openBrands, right.genrankId, left.genrankId);
      if (alt) setLeftId(alt.genrankId);
      return;
    }
    const alt = pickBudgetAlternative(openBrands, left.genrankId, right.genrankId);
    if (alt) setRightId(alt.genrankId);
  }

  function budgetNote(calc: BrandCalc, side: "left" | "right") {
    if (calc.withinBudget) return <p className="muted">{budgetBadgeLocale(calc, locale)}</p>;
    const keepId = side === "left" ? right.genrankId : left.genrankId;
    const alt = pickBudgetAlternative(openBrands, keepId, calc.brand.genrankId);
    return (
      <div className="budget-gap">
        <p className="warn-line">{budgetBadgeLocale(calc, locale)}</p>
        {alt ? (
          <button className="chip" type="button" onClick={() => swapToBudgetAlternative(side)}>
            {t("altSwap")}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <main className="wrap">
      <p className="edition-line tabular">
        {editionLabel} · {t("editionFtc", { year })}
      </p>
      <section className="hero-block">
        <h1>{t("heroTitle")}</h1>
        <p className="hero-finding">
          {allGapStats.status === "ready" ? t("heroFinding", { pct: allGapStats.paybackReversedPct }) : t("heroFindingNeed")}
        </p>
      </section>
      {hydrated && restorable ? (
        <div className="save-status">
          <button className="chip" type="button" onClick={() => applyLastCondition(restorable)}>
            {t("savedLoad")}
          </button>
          <p className="muted">
            {restorable.weekStart && restorable.weekStart !== currentWeekStart
              ? t("savedWeekChanged", { savedWeek: restorable.weekStart, week: currentWeekStart })
              : t("savedWeekSame", { week: currentWeekStart })}
          </p>
        </div>
      ) : null}

      <section className="quiz-card input-card">
        <div className="quiz-head">
          <p className="kicker">{t("budgetKicker")}</p>
          <p className="budget-num tabular">{formatWonLocale(budget * 10_000, locale)}</p>
          <input
            className="budget-slider"
            type="range"
            min={BUDGET_MIN_MANWON}
            max={budgetMax}
            step={BUDGET_STEP_MANWON}
            value={budget}
            onChange={(event) => setBudget(clampBudgetManwon(Number(event.target.value), budgetMax))}
          />
          <p className="muted tabular">
            {formatWonLocale(BUDGET_MIN_MANWON * 10_000, locale)} ~ {formatWonLocale(budgetMax * 10_000, locale)}
          </p>
          <div className="budget-quick">
            {BUDGET_QUICK_MANWON.filter((item) => item >= BUDGET_MIN_MANWON && item <= budgetMax).map((item) => (
              <button
                key={item}
                className={`chip${budget === item ? " on" : ""}`}
                type="button"
                onClick={() => setBudget(item)}
              >
                {formatQuickBudget(item, locale)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="quiz-card input-card detail-card">
        <div className="quiz-head">
          <div className="budget-result">
            <div className="ops-block">
              <p className="kicker">{t("opsMode")}</p>
              <div className="segment segment-2" role="group" aria-label={t("opsMode")}>
                <button className={`segment-item${!deliveryMode ? " on" : ""}`} type="button" aria-pressed={!deliveryMode} onClick={() => setDeliveryMode(false)}>
                  {t("hall")}
                </button>
                <button className={`segment-item${deliveryMode ? " on" : ""}`} type="button" aria-pressed={deliveryMode} onClick={() => setDeliveryMode(true)}>
                  {t("delivery")}
                </button>
              </div>
              {deliveryMode ? (
                <div className="delivery-panel">
                  <div className="delivery-row">
                    <span className="delivery-label">{t("deliveryShare")}</span>
                    <div className="segment segment-3" role="group" aria-label={t("deliveryShare")}>
                      {DELIVERY_SHARES.map((item) => (
                        <button
                          key={item}
                          className={`segment-item${deliveryShare === item ? " on" : ""}`}
                          type="button"
                          onClick={() => setDeliveryShare(item)}
                        >
                          {item === 100 ? t("deliveryShare100") : `${item}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="delivery-row">
                    <span className="delivery-label">{t("platformRate")}</span>
                    <div className="segment segment-3" role="group" aria-label={t("platformRate")}>
                      {PLATFORM_PRESETS.map((item) => (
                        <button
                          key={item}
                          className={`segment-item${!deliveryDetailOpen && platformRate === item ? " on" : ""}`}
                          type="button"
                          onClick={() => {
                            setPlatformRate(item);
                            setBaeminRateInput(String(item));
                            setCoupangRateInput(String(item));
                            setDeliveryDetailOpen(false);
                          }}
                        >
                          {item}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <button className="delivery-detail-toggle" type="button" aria-expanded={deliveryDetailOpen} onClick={() => setDeliveryDetailOpen((open) => !open)}>
                    {t("deliveryDetail")}
                  </button>
                  {deliveryDetailOpen ? (
                    <div className="delivery-detail">
                      <label>
                        <span>{t("baeminShare")}</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          inputMode="decimal"
                          value={baeminShareInput}
                          onChange={(event) => setBaeminShareInput(event.target.value)}
                        />
                      </label>
                      <label>
                        <span>{t("coupangShare")}</span>
                        <input type="number" min={0} max={100} inputMode="decimal" value={String(coupangSharePct)} readOnly />
                      </label>
                      <label>
                        <span>{t("baeminRate")}</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          inputMode="decimal"
                          value={baeminRateInput}
                          onChange={(event) => setBaeminRateInput(event.target.value)}
                        />
                      </label>
                      <label>
                        <span>{t("coupangRate")}</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          inputMode="decimal"
                          value={coupangRateInput}
                          onChange={(event) => setCoupangRateInput(event.target.value)}
                        />
                      </label>
                      <p className="muted delivery-combined">{t("combinedRate", { rate: delivery.platformRatePct.toFixed(1).replace(/\.0$/, "") })}</p>
                    </div>
                  ) : null}
                  <p className="muted delivery-note">{t("deliveryNote")}</p>
                </div>
              ) : null}
            </div>
            <div className="budget-result-head">
              <p className="budget-open">{budgetOpenText}</p>
              {sortedBudgetBrands.length ? (
                <div className="budget-sort">
                  <span className="budget-sort-label">{t("sort")}</span>
                  <div className="segment segment-4" role="group" aria-label={t("sortAria")}>
                    {sortOptions.map((item) => (
                      <button
                        key={item.key}
                        className={`segment-item${budgetSort === item.key ? " on" : ""}`}
                        type="button"
                        aria-pressed={budgetSort === item.key}
                        aria-label={item.label}
                        title={item.label}
                        onClick={() => setBudgetSort(item.key)}
                      >
                        <span className="budget-sort-full">{item.label}</span>
                        <span className="budget-sort-short">{item.short}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            {sortedBudgetBrands.length ? <p className="muted rank-diff-hint">{t("rankDiffHint")}</p> : null}
            {sortedBudgetBrands.length ? (
              <div className="budget-result-body">
                <div className="budget-brand-list">
                  {visibleBudgetBrands.map((item, index) => {
                    const selected = item.brand.genrankId === left?.genrankId || item.brand.genrankId === right?.genrankId;
                    const diff = rankDiffById[item.brand.genrankId];
                    const months = monthsLabelLocale(item, locale);
                    const dir =
                      diff == null
                        ? ""
                        : diff < 0
                          ? t("rankDiffFaster", { n: Math.abs(diff) })
                          : diff > 0
                            ? t("rankDiffSlower", { n: diff })
                            : t("rankDiffSame");
                    const sample = isSmallSample(item.brand) ? ` · ${t("smallSampleBadge", { count: item.brand.stores.franchiseCount })}` : "";
                    const label =
                      budgetSort === "rankDiff" && diff != null
                        ? `${index + 1}. ${item.brand.genrankName} · ${t("listPayback", { months })} (${dir}) · ${t("sortRankDiffShort")} ${diff}${sample}`
                        : `${index + 1}. ${item.brand.genrankName} · ${months}${diff == null ? "" : ` · ${t("sortRankDiffShort")} ${diff}`}${sample}`;
                    return (
                      <button
                        key={item.brand.genrankId}
                        className={`chip${selected ? " on" : ""}`}
                        type="button"
                        onClick={() => compareQuick(item.brand)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                {sortedBudgetBrands.length > 3 ? (
                  <button className="budget-more" type="button" onClick={() => setShowAllBudget((open) => !open)}>
                    {showAllBudget ? t("showTop3") : t("moreBrands", { count: sortedBudgetBrands.length - 3 })}
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="empty-budget">
                <p className="lead">{t("emptyBudget")}</p>
                <p className="muted">{t("emptyBudgetHint")}</p>
                <div className="empty-budget-actions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setBudget(clampBudgetManwon(Math.min(budgetMax, budget + 5000), budgetMax))}
                  >
                    {t("raiseBudget")}
                  </button>
                  <button className="btn secondary" type="button" onClick={() => setBudget(clampBudgetManwon(initialBudget, budgetMax))}>
                    {t("resetBudget")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="inset-pad">
          <div className="cat-chips" role="tablist" aria-label={t("categoryAria")}>
            {FTC_CATEGORIES.map((item) => (
              <button key={item.key} className={`chip${cat === item.key ? " on" : ""}`} type="button" onClick={() => changeCat(item.key)}>
                {categoryLabel(locale, item.key, item.label)}
              </button>
            ))}
          </div>
        </div>
        <div className="select-row">
          <label>
            <span>{t("candidateA")}</span>
            <select value={left.genrankId} onChange={(event) => setLeftId(event.target.value)}>
              {list.map((brand) => (
                <option key={brand.genrankId} value={brand.genrankId}>
                  {brand.genrankName}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("candidateB")}</span>
            <select value={right.genrankId} onChange={(event) => setRightId(event.target.value)}>
              {list.map((brand) => (
                <option key={brand.genrankId} value={brand.genrankId}>
                  {brand.genrankName}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="town-chips chip-pad">
          {chips.map((chip) => (
            <button
              key={`${chip.a}-${chip.b}`}
              className="chip"
              type="button"
              onClick={() => {
                setCat(chip.cat);
                setLeftId(chip.left.genrankId);
                setRightId(chip.right.genrankId);
              }}
            >
              {chip.a} vs {chip.b}
            </button>
          ))}
        </div>
        <div className="inset-pad">
          <p className="kicker">{customTrade ? t("costRate") : deliveryMode ? t("marginDelivery") : t("marginHall")}</p>
          {customTrade ? (
            <div className="segment segment-3">
              {COST_RATES.map((item) => (
                <button key={item} className={`segment-item${costRate === item ? " on" : ""}`} type="button" onClick={() => setCostRate(item)}>
                  {item}%
                </button>
              ))}
            </div>
          ) : (
            <div className="segment segment-4">
              {(deliveryMode ? DELIVERY_MARGINS : MARGINS).map((item) => (
                <button
                  key={item}
                  className={`segment-item${(deliveryMode ? deliveryMargin : hallMargin) === item ? " on" : ""}`}
                  type="button"
                  onClick={() => (deliveryMode ? setDeliveryMargin(item) : setHallMargin(item))}
                >
                  {item}%
                </button>
              ))}
            </div>
          )}
          <p className="muted">{customTrade ? costKeepLineLocale(costRate, locale) : deliveryMode ? deliveryMarginKeepLineLocale(deliveryMargin, locale) : marginKeepLineLocale(hallMargin, locale)}</p>
          <p className="muted trade-note">{t("tradeNote")}</p>
          <p className="muted tax-fee-line">{t("taxFeeLine")}</p>
          <button className="trade-toggle" type="button" aria-expanded={tradeOpen} onClick={() => setTradeOpen((open) => !open)}>
            {t("tradeToggle")}
          </button>
          {tradeOpen ? (
            <div className="trade-panel">
              <label>
                <span>{t("extraStartup")}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder={t("manwonPlaceholder")}
                  value={extraStartupInput}
                  onChange={(event) => setExtraStartupInput(event.target.value.replace(/[^\d]/g, ""))}
                />
              </label>
              <label>
                <span>{t("rent")}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder={t("manwonPlaceholder")}
                  value={rentInput}
                  onChange={(event) => setRentInput(event.target.value.replace(/[^\d]/g, ""))}
                />
              </label>
              <label>
                <span>{t("labor")}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder={t("manwonPlaceholder")}
                  value={laborInput}
                  onChange={(event) => setLaborInput(event.target.value.replace(/[^\d]/g, ""))}
                />
              </label>
              <button
                className="trade-reset"
                type="button"
                onClick={() => {
                  setExtraStartupInput("");
                  setRentInput("");
                  setLaborInput("");
                  setCostRate(50);
                }}
              >
                {t("reset")}
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="quiz-card verdict-card">
        <div className="quiz-head">
          <h2 className="verdict-line">{verdictHeadlineLocale(leftCalc, rightCalc, locale)}</h2>
          <p className="lead">{verdictSupportLocale(leftCalc, rightCalc, locale)}</p>
          {customTrade ? <p className="trade-applied">{t("tradeApplied")}</p> : null}
          {deliveryMode ? <p className="trade-applied">{t("deliveryApplied")}</p> : null}
        </div>
        <MetricRow
          title={t("paybackTitle")}
          kind="payback"
          left={leftCalc}
          right={rightCalc}
          leftValue={paybackHumanLocale(leftCalc, locale)}
          rightValue={paybackHumanLocale(rightCalc, locale)}
          max={paybackMax}
        />
        <MetricRow
          title={t("startupTitle")}
          hint={customTrade ? t("startupHintTrade") : t("startupHint")}
          kind="startup"
          left={leftCalc}
          right={rightCalc}
          leftValue={formatManLocale(leftCalc.startupWon, locale)}
          rightValue={formatManLocale(rightCalc.startupWon, locale)}
          leftNote={budgetNote(leftCalc, "left")}
          rightNote={budgetNote(rightCalc, "right")}
          max={startupMax}
        />
        <MetricRow
          title={t("closeTitle")}
          kind="close"
          left={leftCalc}
          right={rightCalc}
          leftValue={closePlainLocale(leftCalc, locale)}
          rightValue={closePlainLocale(rightCalc, locale)}
          leftNote={
            <p className="muted">
              {t("storesNow", { count: leftCalc.brand.stores.franchiseCount })}
              {isSmallSample(leftCalc.brand) ? ` · ${t("smallSampleBadge", { count: leftCalc.brand.stores.franchiseCount })}` : ""}
            </p>
          }
          rightNote={
            <p className="muted">
              {t("storesNow", { count: rightCalc.brand.stores.franchiseCount })}
              {isSmallSample(rightCalc.brand) ? ` · ${t("smallSampleBadge", { count: rightCalc.brand.stores.franchiseCount })}` : ""}
            </p>
          }
          max={closeMax}
        />
        <div className="ai-chip-row">
          {[leftCalc, rightCalc].map((calc) => (
            <Link key={`close-${calc.brand.genrankId}`} className="chip" href={brandPath(calc.brand.genrankId)}>
              {calc.brand.genrankName} · {aiOftenLabelLocale(liveFor(calc.brand)?.rank || calc.brand.genrankRank, locale)}
            </Link>
          ))}
        </div>
        <p className="muted rank-diff-hint">{t("rankDiffHint")}</p>
        <p className="muted rank-diff-line">
          {leftDiff?.paybackRank != null
            ? t("rankDiffLine", {
                name: left.genrankName,
                aiRank: leftDiff.aiRank,
                paybackRank: leftDiff.paybackRank,
                diff: leftDiff.rankDiff ?? 0,
              })
            : t("rankDiffNone", { name: left.genrankName })}
          {" · "}
          {rightDiff?.paybackRank != null
            ? t("rankDiffLine", {
                name: right.genrankName,
                aiRank: rightDiff.aiRank,
                paybackRank: rightDiff.paybackRank,
                diff: rightDiff.rankDiff ?? 0,
              })
            : t("rankDiffNone", { name: right.genrankName })}
        </p>
        <p className="genrank-link-row">
          <a href={brandGenrankHref(left)} {...GENRANK_LINK}>
            {t("candidateA")} · {left.genrankName} · {t("genrankBrand")}
          </a>
          <a href={brandGenrankHref(right)} {...GENRANK_LINK}>
            {t("candidateB")} · {right.genrankName} · {t("genrankBrand")}
          </a>
          <a href={genrankCategoryUrl(cat)} {...GENRANK_LINK}>
            {categoryLabel(locale, cat, FTC_CATEGORIES.find((item) => item.key === cat)?.label || cat)} · {t("genrankCategory")}
          </a>
          {sourceQuestion ? (
            <a href={genrankQuestionUrl(sourceQuestion.slug)} {...GENRANK_LINK}>
              {t("sourceQuestion")} · {sourceQuestion.text || sourceQuestion.slug} · {t("genrankQuestion")}
            </a>
          ) : null}
        </p>
      </section>

      <section className="next-actions">
        <button
          className="btn"
          type="button"
          onClick={() => copy(`${siteUrl()}${href}`, t("shareCopied"))}
        >
          {t("copyCompareLink")}
        </button>
        <button
          className="btn secondary"
          type="button"
          onClick={() => copy(questions.map((item, index) => `${index + 1}. ${item}`).join("\n"), t("copiedQuestions"))}
        >
          {t("copyQuestionsNow")}
        </button>
      </section>

      <section className="quiz-card gap-card">
        <div className="quiz-head">
          <p className="kicker">{t("sourceLine")}</p>
          <h2>{t("gapTitle")}</h2>
          <p className="all-gap-fact">
            {allGapStats.status === "missing-api"
              ? t("allGapMissing")
              : allGapStats.status === "insufficient"
                ? t("allGapNeed")
                : t("allGapFact", {
                    n: allGapStats.matched,
                    paybackPct: allGapStats.paybackReversedPct,
                    pct: allGapStats.reversedPct,
                    k: allGapStats.topK,
                    hit: allGapStats.topAlsoPayback,
                    top: allGapStats.topCount,
                    avg: allGapStats.avgRankGap,
                  })}
          </p>
          {allGapStats.status === "ready" && allGapStats.largest ? (
            <p className="muted">
              {t("allGapLargest", {
                aiName: allGapStats.largest.aiName,
                aiRank: allGapStats.largest.aiRank,
                aiMonths: allGapStats.largest.aiMonths,
                aiClose: allGapStats.largest.aiCloseRate == null ? t("noRecord") : `${allGapStats.largest.aiCloseRate.toFixed(1)}%`,
                realName: allGapStats.largest.realName,
                realRank: allGapStats.largest.realRank,
                realMonths: allGapStats.largest.realMonths,
                realClose: allGapStats.largest.realCloseRate == null ? t("noRecord") : `${allGapStats.largest.realCloseRate.toFixed(1)}%`,
                week: allGapStats.weekStart,
              })}
            </p>
          ) : allGapStats.status === "ready" ? (
            <p className="muted">
              {t("allGapFactNoPair", {
                n: allGapStats.matched,
                avg: allGapStats.avgRankGap,
                k: allGapStats.topK,
                hit: allGapStats.topAlsoPayback,
                top: allGapStats.topCount,
                week: allGapStats.weekStart,
              })}
            </p>
          ) : null}
          {gap.status === "missing-api" ? <p className="lead">{t("gapMissing")}</p> : null}
          {gap.status === "insufficient" ? <p className="lead">{t("gapNeedTwo")}</p> : null}
          {gap.status === "ready" ? (
            <>
              <p className="lead">
                {gap.reversed && gap.payback && gap.payback.brand.genrankId !== gap.ai.brand.genrankId && gap.close && gap.close.brand.genrankId !== gap.ai.brand.genrankId
                  ? t("gapFactBoth", {
                      aiName: gap.ai.brand.genrankName,
                      aiRank: gap.ai.liveRank,
                      paybackName: gap.payback.brand.genrankName,
                      monthGap: gap.monthGap ?? 0,
                      closeName: gap.close.brand.genrankName,
                      closeGap: gap.closeGapPp ?? 0,
                    })
                  : gap.reversed && gap.payback && gap.payback.brand.genrankId !== gap.ai.brand.genrankId
                    ? t("gapFactPayback", {
                        aiName: gap.ai.brand.genrankName,
                        aiRank: gap.ai.liveRank,
                        realName: gap.payback.brand.genrankName,
                        monthGap: gap.monthGap ?? 0,
                      })
                    : gap.reversed && gap.close && gap.close.brand.genrankId !== gap.ai.brand.genrankId
                      ? t("gapFactClose", {
                          aiName: gap.ai.brand.genrankName,
                          aiRank: gap.ai.liveRank,
                          realName: gap.close.brand.genrankName,
                          closeGap: gap.closeGapPp ?? 0,
                        })
                      : t("gapFactAligned", { aiName: gap.ai.brand.genrankName, aiRank: gap.ai.liveRank })}
              </p>
              <p className="muted">
                {(() => {
                  const real = gap.payback && gap.payback.brand.genrankId !== gap.ai.brand.genrankId ? gap.payback : gap.close && gap.close.brand.genrankId !== gap.ai.brand.genrankId ? gap.close : gap.ai;
                  const monthsOf = (side: typeof gap.ai) =>
                    side.paybackMonths == null ? t("cannotCalc") : t("monthsApprox", { n: Math.round(side.paybackMonths) });
                  const closeOf = (side: typeof gap.ai) => (side.closeRate == null ? t("noRecord") : `${side.closeRate.toFixed(1)}%`);
                  return t("gapEvidence", {
                    aiName: gap.ai.brand.genrankName,
                    aiRank: gap.ai.liveRank,
                    score: gap.ai.liveScore == null ? t("scoreNone") : gap.ai.liveScore,
                    aiMonths: monthsOf(gap.ai),
                    aiClose: closeOf(gap.ai),
                    realName: real.brand.genrankName,
                    realRank: real.liveRank,
                    realMonths: monthsOf(real),
                    realClose: closeOf(real),
                    realStartup: formatWonLocale(real.startupWon, locale),
                    week: gap.weekStart,
                  });
                })()}
              </p>
              {gap.close &&
              gap.payback &&
              gap.close.brand.genrankId !== gap.ai.brand.genrankId &&
              gap.close.brand.genrankId !== gap.payback.brand.genrankId ? (
                <p className="muted">
                  {t("gapCloseEvidence", {
                    name: gap.close.brand.genrankName,
                    rank: gap.close.liveRank,
                    months: gap.close.paybackMonths == null ? t("cannotCalc") : t("monthsApprox", { n: Math.round(gap.close.paybackMonths) }),
                    closeRate: gap.close.closeRate == null ? t("noRecord") : `${gap.close.closeRate.toFixed(1)}%`,
                    startup: formatWonLocale(gap.close.startupWon, locale),
                  })}
                </p>
              ) : null}
            </>
          ) : null}
          <p className="muted">{t("gapRecheck")}</p>
          <p className="genrank-link-row">
            {gap.status === "ready" ? (
              <>
                <a href={genrankBrandUrl(gap.ai.liveSlug || gap.ai.brand.genrankSlug || gap.ai.brand.genrankId, gap.ai.liveUrl)} {...GENRANK_LINK}>
                  {gap.ai.brand.genrankName} · {t("genrankBrand")}
                </a>
                {gap.payback && gap.payback.brand.genrankId !== gap.ai.brand.genrankId ? (
                  <a href={genrankBrandUrl(gap.payback.liveSlug || gap.payback.brand.genrankSlug || gap.payback.brand.genrankId, gap.payback.liveUrl)} {...GENRANK_LINK}>
                    {gap.payback.brand.genrankName} · {t("genrankBrand")}
                  </a>
                ) : null}
              </>
            ) : null}
            <a href={genrankCategoryUrl(cat)} {...GENRANK_LINK}>
              {t("genrankCategory")}
            </a>
            {sourceQuestion ? (
              <a href={genrankQuestionUrl(sourceQuestion.slug)} {...GENRANK_LINK}>
                {t("genrankQuestion")}
              </a>
            ) : null}
          </p>
        </div>
      </section>

      <details className="quiz-card guide-details">
        <summary>{t("guideSummary")}</summary>
        <div className="inset-pad">
          <p>{customTrade ? formulaLineTradeLocale(costRate, delivery, locale) : formulaLineLocale(margin, delivery, locale)}</p>
          <p className="muted">
            {t("monthlySales", {
              left: left.genrankName,
              leftSales: formatWonLocale(leftCalc.monthlySalesWon, locale),
              right: right.genrankName,
              rightSales: formatWonLocale(rightCalc.monthlySalesWon, locale),
            })}
          </p>
          <p className="muted">
            {customTrade
              ? deliveryMode
                ? t("formulaNoteTradeDelivery")
                : t("formulaNoteTrade")
              : deliveryMode
                ? t("formulaNoteDelivery")
                : t("formulaNoteHall")}
          </p>
          <p className="muted">
            {left.genrankName} · {left.ftcBrandName} · {left.corpName}
          </p>
          <p className="muted">
            {right.genrankName} · {right.ftcBrandName} · {right.corpName}
          </p>
          <p className="muted">
            {editionLabel} {left.categoryName} · {aiOftenLabelLocale(left.genrankRank, locale)} · {aiOftenLabelLocale(right.genrankRank, locale)}
          </p>
          {cites.slice(0, 6).map((domain) => (
            <p key={domain} className="muted">
              {t("citeSource", { domain })}
            </p>
          ))}
          <p className="muted">{t("sourceYear", { year })}</p>
        </div>
      </details>

      <section className="quiz-card print-pack">
        <div className="quiz-head">
          <h2>{t("questionsTitle")}</h2>
        </div>
        <ol className="question-list">
          {questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
        <div className="stack-actions">
          <button className="btn wide" type="button" onClick={() => copy(questions.map((item, index) => `${index + 1}. ${item}`).join("\n"), t("copiedQuestions"))}>
            <span suppressHydrationWarning>
              <ClipboardCopy size={16} strokeWidth={1.6} />
            </span>
            {t("copyQuestions")}
          </button>
          <button className="btn secondary wide" type="button" onClick={() => window.print()}>
            <span suppressHydrationWarning>
              <Printer size={16} strokeWidth={1.6} />
            </span>
            {t("printPdf")}
          </button>
        </div>
      </section>

      <section className="action-bar">
        <a className="btn wide" href={ftcViewerUrl()} rel="noopener noreferrer" target="_blank">
          <span suppressHydrationWarning>
            <ExternalLink size={16} strokeWidth={1.6} />
          </span>
          {t("ftcViewer")}
        </a>
        <a className="btn secondary wide" href={genrankCategoryUrl(cat)} {...GENRANK_LINK}>
          <span suppressHydrationWarning>
            <ExternalLink size={16} strokeWidth={1.6} />
          </span>
          {t("genrankOriginal")}
        </a>
        <button
          className="btn secondary wide"
          type="button"
          onClick={() => {
            const next = toggleSavedCompare({
              id: saveId,
              href,
              left: left.genrankName,
              right: right.genrankName,
              categoryLabel: categoryLabel(locale, cat, FTC_CATEGORIES.find((item) => item.key === cat)?.label || cat),
              budgetManwon: budget,
              savedAt: Date.now(),
            });
            setKept(next);
            setSaved(readSavedCompares());
            setToast(next ? t("saved") : t("unsaved"));
          }}
        >
          <span suppressHydrationWarning>
            <Bookmark size={16} strokeWidth={1.6} />
          </span>
          {kept ? t("unsave") : t("save")}
        </button>
      </section>
      {toast ? <p className="toast">{toast}</p> : null}
      <p className="muted disclaimer">{t("footerDisclaimer")}</p>

      {saved.length ? (
        <section className="saved-card">
          <div className="quiz-head">
            <h2>{t("savedTitle")}</h2>
          </div>
          <ul className="inset-list">
            {saved.map((item) => (
              <li key={item.id}>
                <a className="inset-row" href={item.href}>
                  <span>
                    {item.left} vs {item.right}
                    <small className="saved-meta">
                      {item.categoryLabel} · {formatWonLocale(item.budgetManwon * 10_000, locale)}
                    </small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
