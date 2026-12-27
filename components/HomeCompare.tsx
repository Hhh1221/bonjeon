"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bookmark, ClipboardCopy, ExternalLink, Printer, Share2 } from "lucide-react";
import {
  BUDGET_MIN_MANWON,
  BUDGET_QUICK_MANWON,
  BUDGET_STEP_MANWON,
  budgetBadge,
  budgetMaxManwon,
  budgetOpenBrands,
  calcBrand,
  clampBudgetManwon,
  costKeepLine,
  deliveryMarginKeepLine,
  factcheckQuestions,
  aiOftenLabel,
  closePlain,
  combinedPlatformRatePct,
  formulaLine,
  formulaLineTrade,
  hasTradeInput,
  marginKeepLine,
  monthsLabel,
  paybackHuman,
  pickBudgetAlternative,
  shareText,
  verdictHeadline,
  verdictSupport,
  type BrandCalc,
  type DeliveryInput,
  type TradeInput,
} from "@/lib/bonjeon";
import { FTC_CATEGORIES, type FtcBrand } from "@/lib/ftc";
import { formatMan, formatWon } from "@/lib/money";
import { readSavedCompares, toggleSavedCompare, type SavedCompare } from "@/lib/savedCompare";
import { brandPath, comparePath, ftcViewerUrl, genrankCategoryUrl, siteUrl } from "@/lib/urls";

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

type BudgetSort = "payback" | "startup" | "close";

const BUDGET_SORTS: { key: BudgetSort; label: string; short: string }[] = [
  { key: "payback", label: "본전 빠른 순", short: "본전" },
  { key: "startup", label: "초기 비용 낮은 순", short: "비용" },
  { key: "close", label: "폐점률 낮은 순", short: "폐점" },
];

function budgetSortValue(calc: BrandCalc, sort: BudgetSort): number | null {
  if (sort === "payback") return calc.paybackMonths;
  if (sort === "startup") return calc.startupWon > 0 ? calc.startupWon : null;
  return calc.closeRate;
}

function sortBudgetBrands(items: BrandCalc[], sort: BudgetSort): BrandCalc[] {
  return [...items].sort((a, b) => {
    const av = budgetSortValue(a, sort);
    const bv = budgetSortValue(b, sort);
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
  editionLabel: string;
  year: number;
  initialBudget: number;
  initialCat: string;
  initialA?: string;
  initialB?: string;
  initialMargin: number;
}) {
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

  useEffect(() => {
    setSaved(readSavedCompares());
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
  const questions = leftCalc && rightCalc ? factcheckQuestions(leftCalc, rightCalc, cites[0] || "GenRank.com") : [];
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
  const sortedBudgetBrands = useMemo(() => sortBudgetBrands(withinBudgetBrands, budgetSort), [withinBudgetBrands, budgetSort]);
  const visibleBudgetBrands = showAllBudget ? sortedBudgetBrands : sortedBudgetBrands.slice(0, 3);
  const sortLabel = BUDGET_SORTS.find((item) => item.key === budgetSort)?.label || "본전 빠른 순";
  const budgetOpenText =
    sortedBudgetBrands.length > 3 && !showAllBudget
      ? `예산 내 ${sortedBudgetBrands.length}곳 중 ${sortLabel} 상위 3곳`
      : `예산 내 ${sortedBudgetBrands.length}곳 전체 · ${sortLabel}`;

  useEffect(() => {
    setKept(readSavedCompares().some((item) => item.id === saveId));
  }, [saveId]);

  useEffect(() => {
    window.history.replaceState(null, "", href);
  }, [href]);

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
      setToast(copied ? ok : "복사에 실패했습니다");
    }
  }

  function changeCat(next: string) {
    setCat(next);
    setLeftId("");
    setRightId("");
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
        <p className="muted">이 업종에서 숫자를 맞춰 둔 브랜드가 부족합니다.</p>
      </main>
    );
  }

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
    if (calc.withinBudget) return <p className="muted">{budgetBadge(calc)}</p>;
    const keepId = side === "left" ? right.genrankId : left.genrankId;
    const alt = pickBudgetAlternative(openBrands, keepId, calc.brand.genrankId);
    return (
      <div className="budget-gap">
        <p className="warn-line">{budgetBadge(calc)}</p>
        {alt ? (
          <button className="chip" type="button" onClick={() => swapToBudgetAlternative(side)}>
            내 예산으로 열 수 있는 대안으로 바꾸기
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <main className="wrap">
      <p className="edition-line tabular">
        {editionLabel} · 공정위 {year}년 숫자
      </p>
      <section className="hero-block">
        <h1>AI가 꼽은 프랜차이즈, 본전 뽑는 데 몇 달?</h1>
        <p className="lead">계약서에 도장 찍기 전, 내 예산으로 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게를 바로 비교합니다.</p>
      </section>

      <section className="quiz-card input-card">
        <div className="quiz-head">
          <p className="kicker">내 창업 예산</p>
          <p className="budget-num tabular">{formatWon(budget * 10_000)}</p>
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
            {formatWon(BUDGET_MIN_MANWON * 10_000)} ~ {formatWon(budgetMax * 10_000)}
          </p>
          <div className="budget-quick">
            {BUDGET_QUICK_MANWON.filter((item) => item >= BUDGET_MIN_MANWON && item <= budgetMax).map((item) => (
              <button
                key={item}
                className={`chip${budget === item ? " on" : ""}`}
                type="button"
                onClick={() => setBudget(item)}
              >
                {item === 5000 ? "5천만" : formatWon(item * 10_000).replace(" 원", "")}
              </button>
            ))}
          </div>
          <div className="budget-result">
            <div className="ops-block">
              <p className="kicker">운영 형태</p>
              <div className="segment segment-2" role="group" aria-label="운영 형태">
                <button className={`segment-item${!deliveryMode ? " on" : ""}`} type="button" aria-pressed={!deliveryMode} onClick={() => setDeliveryMode(false)}>
                  홀 중심
                </button>
                <button className={`segment-item${deliveryMode ? " on" : ""}`} type="button" aria-pressed={deliveryMode} onClick={() => setDeliveryMode(true)}>
                  배달 병행·전문
                </button>
              </div>
              {deliveryMode ? (
                <div className="delivery-panel">
                  <div className="delivery-row">
                    <span className="delivery-label">배달 매출 비중</span>
                    <div className="segment segment-3" role="group" aria-label="배달 매출 비중">
                      {DELIVERY_SHARES.map((item) => (
                        <button
                          key={item}
                          className={`segment-item${deliveryShare === item ? " on" : ""}`}
                          type="button"
                          onClick={() => setDeliveryShare(item)}
                        >
                          {item === 100 ? "100% 배달 전문" : `${item}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="delivery-row">
                    <span className="delivery-label">플랫폼 차감률(가정)</span>
                    <div className="segment segment-3" role="group" aria-label="플랫폼 차감률 가정">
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
                    배민·쿠팡이츠 비중·수수료 세부 입력
                  </button>
                  {deliveryDetailOpen ? (
                    <div className="delivery-detail">
                      <label>
                        <span>배민 비중 (%)</span>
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
                        <span>쿠팡이츠 비중 (%)</span>
                        <input type="number" min={0} max={100} inputMode="decimal" value={String(coupangSharePct)} readOnly />
                      </label>
                      <label>
                        <span>배민 차감률 (%)</span>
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
                        <span>쿠팡이츠 차감률 (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          inputMode="decimal"
                          value={coupangRateInput}
                          onChange={(event) => setCoupangRateInput(event.target.value)}
                        />
                      </label>
                      <p className="muted delivery-combined">합산 플랫폼 차감률 {delivery.platformRatePct.toFixed(1).replace(/\.0$/, "")}%</p>
                    </div>
                  ) : null}
                  <p className="muted delivery-note">※ 배민·쿠팡이츠 중개수수료·배달비·포장재는 매출 구간별 상생요금제에 따라 달라지는 가정치예요.</p>
                </div>
              ) : null}
            </div>
            <div className="budget-result-head">
              <p className="budget-open">{budgetOpenText}</p>
              {sortedBudgetBrands.length ? (
                <div className="budget-sort">
                  <span className="budget-sort-label">정렬</span>
                  <div className="segment segment-3" role="group" aria-label="예산 내 브랜드 정렬">
                    {BUDGET_SORTS.map((item) => (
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
            {sortedBudgetBrands.length ? (
              <div className="budget-result-body">
                <div className="budget-brand-list">
                  {visibleBudgetBrands.map((item) => {
                    const selected = item.brand.genrankId === left?.genrankId || item.brand.genrankId === right?.genrankId;
                    return (
                      <button
                        key={item.brand.genrankId}
                        className={`chip${selected ? " on" : ""}`}
                        type="button"
                        onClick={() => compareQuick(item.brand)}
                      >
                        {item.brand.genrankName} · {monthsLabel(item)}
                      </button>
                    );
                  })}
                </div>
                {sortedBudgetBrands.length > 3 ? (
                  <button className="budget-more" type="button" onClick={() => setShowAllBudget((open) => !open)}>
                    {showAllBudget ? "상위 3곳만 보기" : `나머지 ${sortedBudgetBrands.length - 3}곳 더 보기`}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className="inset-pad">
          <div className="cat-chips" role="tablist" aria-label="업종">
            {FTC_CATEGORIES.map((item) => (
              <button key={item.key} className={`chip${cat === item.key ? " on" : ""}`} type="button" onClick={() => changeCat(item.key)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="select-row">
          <label>
            <span>후보 A</span>
            <select value={left.genrankId} onChange={(event) => setLeftId(event.target.value)}>
              {list.map((brand) => (
                <option key={brand.genrankId} value={brand.genrankId}>
                  {brand.genrankName}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>후보 B</span>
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
          <p className="kicker">{customTrade ? "재료·기타 원가율 가정" : deliveryMode ? "배달 수수료 제외 전 예상 마진" : "팔아서 내 주머니에 남는 비율"}</p>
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
          <p className="muted">{customTrade ? costKeepLine(costRate) : deliveryMode ? deliveryMarginKeepLine(deliveryMargin) : marginKeepLine(hallMargin)}</p>
          <p className="muted trade-note">공정위 공시에는 권리금·보증금·월세·인건비가 빠져 있어요.</p>
          <button className="trade-toggle" type="button" aria-expanded={tradeOpen} onClick={() => setTradeOpen((open) => !open)}>
            내 상권 조건 직접 넣기 (선택)
          </button>
          {tradeOpen ? (
            <div className="trade-panel">
              <label>
                <span>보증금 + 권리금 (추가 초기 비용)</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="만 원"
                  value={extraStartupInput}
                  onChange={(event) => setExtraStartupInput(event.target.value)}
                />
              </label>
              <label>
                <span>월세 · 관리비 (월 고정비)</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="만 원"
                  value={rentInput}
                  onChange={(event) => setRentInput(event.target.value)}
                />
              </label>
              <label>
                <span>월 인건비 (월 고정비)</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="만 원"
                  value={laborInput}
                  onChange={(event) => setLaborInput(event.target.value)}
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
                초기화
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="quiz-card verdict-card">
        <div className="quiz-head">
          <h2 className="verdict-line">{verdictHeadline(leftCalc, rightCalc)}</h2>
          <p className="lead">{verdictSupport(leftCalc, rightCalc)}</p>
          {customTrade ? <p className="trade-applied">사용자 입력 반영됨</p> : null}
          {deliveryMode ? <p className="trade-applied">배달 조건 반영됨</p> : null}
        </div>
        <MetricRow
          title="본전 뽑는 데 걸리는 시간"
          kind="payback"
          left={leftCalc}
          right={rightCalc}
          leftValue={paybackHuman(leftCalc)}
          rightValue={paybackHuman(rightCalc)}
          max={paybackMax}
        />
        <MetricRow
          title="가게 여는 기본 돈"
          hint={customTrade ? "공정위 창업비에 입력한 보증금·권리금을 더한 금액" : "가게 보증금·권리금은 별도"}
          kind="startup"
          left={leftCalc}
          right={rightCalc}
          leftValue={formatMan(leftCalc.startupWon)}
          rightValue={formatMan(rightCalc.startupWon)}
          leftNote={budgetNote(leftCalc, "left")}
          rightNote={budgetNote(rightCalc, "right")}
          max={startupMax}
        />
        <MetricRow
          title="작년에 문 닫은 가게"
          kind="close"
          left={leftCalc}
          right={rightCalc}
          leftValue={closePlain(leftCalc)}
          rightValue={closePlain(rightCalc)}
          leftNote={<p className="muted">{`지금 가게 ${leftCalc.brand.stores.franchiseCount}곳`}</p>}
          rightNote={<p className="muted">{`지금 가게 ${rightCalc.brand.stores.franchiseCount}곳`}</p>}
          max={closeMax}
        />
        <div className="ai-chip-row">
          {[leftCalc, rightCalc].map((calc) => (
            <Link key={`close-${calc.brand.genrankId}`} className="chip" href={brandPath(calc.brand.genrankId)}>
              {calc.brand.genrankName} · {aiOftenLabel(calc.brand.genrankRank)}
            </Link>
          ))}
        </div>
      </section>

      <details className="quiz-card guide-details">
        <summary>계산 근거 · 출처 상세 보기</summary>
        <div className="inset-pad">
          <p>{customTrade ? formulaLineTrade(costRate, delivery) : formulaLine(margin, delivery)}</p>
          <p className="muted">
            {left.genrankName} 한 달 평균 파는 돈 {formatWon(leftCalc.monthlySalesWon)} · {right.genrankName} {formatWon(rightCalc.monthlySalesWon)}
          </p>
          <p className="muted">
            {customTrade
              ? deliveryMode
                ? "입력한 보증금·권리금·월세·인건비와 배달 플랫폼 차감을 반영한 계산"
                : "입력한 보증금·권리금·월세·인건비를 반영한 계산"
              : deliveryMode
                ? "배달 매출 비중과 플랫폼 차감률 가정을 반영한 계산"
                : "재료비·월세·알바비 빼기 전"}
          </p>
          <p className="muted">
            {left.genrankName} · {left.ftcBrandName} · {left.corpName}
          </p>
          <p className="muted">
            {right.genrankName} · {right.ftcBrandName} · {right.corpName}
          </p>
          <p className="muted">
            {editionLabel} {left.categoryName} · {aiOftenLabel(left.genrankRank)} · {aiOftenLabel(right.genrankRank)}
          </p>
          {cites.slice(0, 6).map((domain) => (
            <p key={domain} className="muted">
              인용 출처 {domain}
            </p>
          ))}
          <p className="muted">출처: GenRank.com · 공정위 {year}년 정보공개서</p>
        </div>
      </details>

      <section className="quiz-card print-pack">
        <div className="quiz-head">
          <h2>본사에 바로 물어볼 질문</h2>
        </div>
        <ol className="question-list">
          {questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
        <div className="stack-actions">
          <button className="btn wide" type="button" onClick={() => copy(questions.map((item, index) => `${index + 1}. ${item}`).join("\n"), "질문지를 복사했습니다")}>
            <span suppressHydrationWarning>
              <ClipboardCopy size={16} strokeWidth={1.6} />
            </span>
            질문지 복사
          </button>
          <button className="btn secondary wide" type="button" onClick={() => window.print()}>
            <span suppressHydrationWarning>
              <Printer size={16} strokeWidth={1.6} />
            </span>
            인쇄 / PDF 저장
          </button>
        </div>
      </section>

      <section className="action-bar">
        <a className="btn wide" href={ftcViewerUrl()} rel="noreferrer">
          <span suppressHydrationWarning>
            <ExternalLink size={16} strokeWidth={1.6} />
          </span>
          공정위 공개 자료 보기
        </a>
        <a className="btn secondary wide" href={genrankCategoryUrl(cat)} rel="noreferrer">
          <span suppressHydrationWarning>
            <ExternalLink size={16} strokeWidth={1.6} />
          </span>
          GenRank 원문 보기
        </a>
        <button
          className="btn secondary wide"
          type="button"
          onClick={() =>
            copy(
              shareText({
                left: left.genrankName,
                right: right.genrankName,
                budgetManwon: budget,
                url: `${siteUrl()}${href}`,
              }),
              "비교 링크를 복사했습니다",
            )
          }
        >
          <span suppressHydrationWarning>
            <Share2 size={16} strokeWidth={1.6} />
          </span>
          가족·동업자에게 비교 링크 복사
        </button>
        <button
          className="btn secondary wide"
          type="button"
          onClick={() => {
            const next = toggleSavedCompare({
              id: saveId,
              href,
              left: left.genrankName,
              right: right.genrankName,
              categoryLabel: FTC_CATEGORIES.find((item) => item.key === cat)?.label || cat,
              budgetManwon: budget,
              savedAt: Date.now(),
            });
            setKept(next);
            setSaved(readSavedCompares());
            setToast(next ? "내 후보를 저장했습니다" : "저장을 해제했습니다");
          }}
        >
          <span suppressHydrationWarning>
            <Bookmark size={16} strokeWidth={1.6} />
          </span>
          {kept ? "내 후보 저장 해제" : "내 후보 저장"}
        </button>
      </section>
      {toast ? <p className="toast">{toast}</p> : null}
      <p className="muted disclaimer">
        GenRank.com 해당 주 측정 기록과 공정거래위원회 공개 숫자를 나란히 보여 주는 참고 정보이며, 창업을 대신 결정해 주거나 특정 브랜드를 밀어 주는 글이 아닙니다.
      </p>

      {saved.length ? (
        <section className="saved-card">
          <div className="quiz-head">
            <h2>저장한 비교</h2>
          </div>
          <ul className="inset-list">
            {saved.map((item) => (
              <li key={item.id}>
                <a className="inset-row" href={item.href}>
                  <span>
                    {item.left} vs {item.right}
                    <small className="saved-meta">
                      {item.categoryLabel} · {formatWon(item.budgetManwon * 10_000)}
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
