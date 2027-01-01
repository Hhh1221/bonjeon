"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DataStatusNotice } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { paybackMonths, type BonjeonBrand, type BonjeonPayload } from "@/lib/bonjeonCalc";
import { discoveryText } from "@/lib/uiCopy";
import {
  categoryName,
  categoryTab,
  exitLabelText,
  formatEdition,
  formatManwon,
  formatMonths,
  formatWon,
} from "@/lib/i18n";
import { GENRANK_LINK, genrankBrandUrl, genrankCategoryUrl } from "@/lib/urls";
import { readVillageLog } from "@/lib/villageLog";

const WATCH_KEY = "bonjeon.watch";

interface WatchItem {
  id: string;
  name: string;
  categoryKey: string;
  rank: number;
  genrankUrl?: string;
}

interface WatchState {
  weekStart: string;
  items: WatchItem[];
}

function readWatch(): WatchState | null {
  try {
    const raw = window.localStorage.getItem(WATCH_KEY);
    return raw ? (JSON.parse(raw) as WatchState) : null;
  } catch {
    return null;
  }
}

function pct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

function perHundred(rate: number): string {
  return (rate * 100).toFixed(1);
}

function defaultRight(brands: BonjeonBrand[], leftId: string) {
  const others = brands.filter((brand) => brand.id !== leftId);
  return [...others].sort((a, b) => b.nameChanged - a.nameChanged)[0]?.id || leftId;
}

/** 뽑기 결과나 내 기록에서 ?brand= 또는 ?left=&right=로 넘어온 브랜드를 고른다. 화면은 이 값을 기다리지 않는다. */
function BrandFromAddress({ onPick, onPair }: { onPick: (id: string) => void; onPair: (left: string, right: string) => void }) {
  const params = useSearchParams();
  const brand = params.get("brand");
  const left = params.get("left");
  const right = params.get("right");
  useEffect(() => {
    if (left && right && left !== right) onPair(left, right);
    else if (brand) onPick(brand);
    else if (left) onPick(left);
  }, [brand, left, right, onPick, onPair]);
  return null;
}

export function BonjeonBoard({ data }: { data: BonjeonPayload }) {
  const { locale, t } = useLocale();
  const [categoryKey, setCategoryKey] = useState(data.categories[0]?.key || "places-cafes");
  const category = data.categories.find((item) => item.key === categoryKey) || data.categories[0];
  const [leftId, setLeftId] = useState(category?.brands[0]?.id || "");
  const [rightId, setRightId] = useState(() => defaultRight(category?.brands || [], category?.brands[0]?.id || ""));
  const [budget, setBudget] = useState(100_000_000);
  const [budgetFree, setBudgetFree] = useState(false);
  const [margin, setMargin] = useState(0.15);
  const [watch, setWatch] = useState<WatchState | null>(null);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [logBrandIds, setLogBrandIds] = useState<string[]>([]);

  useEffect(() => {
    setWatch(readWatch());
    const ids: string[] = [];
    const seen = new Set<string>();
    for (const item of readVillageLog()) {
      if (seen.has(item.brandId)) continue;
      seen.add(item.brandId);
      ids.push(item.brandId);
    }
    setLogBrandIds(ids);
  }, []);

  const left = category?.brands.find((item) => item.id === leftId) || category?.brands[0];
  const right = category?.brands.find((item) => item.id === rightId) || category?.brands[1] || category?.brands[0];
  const affordable = (category?.brands || []).filter((brand) => budgetFree || brand.startupThousand * 1000 <= budget);
  const budgetFill = `${((budget - 30_000_000) / (4_000_000_000 - 30_000_000)) * 100}%`;
  const shownName = category ? categoryName(locale, category.key, category.name) : "";

  const questions = useMemo(() => {
    if (!left || !right) return [];
    const closedMore = left.closed + left.nameChanged >= right.closed + right.nameChanged ? left : right;
    const leftMonths = paybackMonths(left.startupThousand, left.avgSalesThousand, margin);
    const rightMonths = paybackMonths(right.startupThousand, right.avgSalesThousand, margin);
    const slower =
      leftMonths != null && rightMonths != null
        ? leftMonths >= rightMonths
          ? left
          : right
        : left.startupThousand >= right.startupThousand
          ? left
          : right;
    const faster = slower === left ? right : left;
    const monthGap = leftMonths != null && rightMonths != null ? Math.abs(Math.round(leftMonths) - Math.round(rightMonths)) : 0;
    const costGap = formatWon(locale, Math.abs(left.startupThousand - right.startupThousand) * 1000);
    const aiBetter = left.rank <= right.rank ? left : right;
    const monthlySales = formatWon(locale, (left.avgSalesThousand * 1000) / 12);
    const code = slower.name.charCodeAt(slower.name.length - 1);
    const batchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
    const slowerTopic = locale === "ko" ? t(batchim ? "topicEun" : "topicNeun") : "";
    const paybackQuestion =
      monthGap > 0
        ? t("qGap", { slower: slower.name, slowerTopic, faster: faster.name, months: monthGap, cost: costGap })
        : t("qSimilar", { slower: slower.name, faster: faster.name, cost: costGap });
    return [
      t("qCost", { name: left.name, cost: formatManwon(locale, left.startupThousand) }),
      t("qSales", { name: left.name, sales: monthlySales }),
      t("qExit", { name: closedMore.name, closed: closedMore.closed, changed: closedMore.nameChanged }),
      paybackQuestion,
      t("qReturn", { name: aiBetter.name }),
    ];
  }, [left, right, margin, locale, t]);

  const rankMoves = useMemo(() => {
    if (!watch || watch.weekStart === data.weekStart) return [];
    return watch.items.map((item) => {
      const pack = data.categories.find((categoryItem) => categoryItem.key === item.categoryKey);
      const current = pack?.brands.find((brand) => brand.id === item.id);
      return {
        ...item,
        currentRank: current?.rank ?? null,
        delta: current ? item.rank - current.rank : null,
      };
    });
  }, [data.categories, data.weekStart, watch]);

  function chooseCategory(next: string) {
    const brands = data.categories.find((item) => item.key === next)?.brands || [];
    const nextLeft = brands[0]?.id || "";
    setCategoryKey(next);
    setLeftId(nextLeft);
    setRightId(defaultRight(brands, nextLeft));
  }

  const pickBrand = useCallback(
    (id: string) => {
      const pack = data.categories.find((item) => item.brands.some((brand) => brand.id === id));
      if (!pack) return;
      setCategoryKey(pack.key);
      setLeftId(id);
      setRightId(defaultRight(pack.brands, id));
    },
    [data.categories],
  );

  const pickPair = useCallback(
    (left: string, right: string) => {
      const pack = data.categories.find(
        (item) => item.brands.some((brand) => brand.id === left) && item.brands.some((brand) => brand.id === right),
      );
      if (!pack) {
        pickBrand(left);
        return;
      }
      setCategoryKey(pack.key);
      setLeftId(left);
      setRightId(right);
    },
    [data.categories, pickBrand],
  );

  function saveWatch(brand: BonjeonBrand) {
    const current = readWatch();
    const sameWeek = current?.weekStart === data.weekStart ? current.items : [];
    const nextItems = [
      { id: brand.id, name: brand.name, categoryKey: brand.categoryKey, rank: brand.rank, genrankUrl: brand.genrankUrl },
      ...sameWeek.filter((item) => item.id !== brand.id),
    ].slice(0, 3);
    const next = { weekStart: data.weekStart, items: nextItems };
    window.localStorage.setItem(WATCH_KEY, JSON.stringify(next));
    setWatch(next);
  }

  if (!category || !left || !right) {
    return (
      <DataStatusNotice status="empty" message={t("bonjeonEmpty")}>
        {data.categories
          .filter((item) => item.brands.length)
          .map((item) => (
            <button key={item.key} className="soft-btn" type="button" onClick={() => chooseCategory(item.key)}>
              {categoryTab(locale, item.key, item.tab)}
            </button>
          ))}
        <Link className="primary-btn" href="/claw">
          {t("backMachine")}
        </Link>
      </DataStatusNotice>
    );
  }

  const liveBrands = category.brands.filter((brand) => brand.rankLive);
  const discovery = discoveryText(locale, liveBrands.length ? liveBrands : category.brands, margin);
  const logBrands = logBrandIds
    .map((id) => data.categories.flatMap((pack) => pack.brands).find((brand) => brand.id === id))
    .filter((brand): brand is BonjeonBrand => Boolean(brand));

  return (
    <div className="bonjeon-board">
      <Suspense fallback={null}>
        <BrandFromAddress onPick={pickBrand} onPair={pickPair} />
      </Suspense>
      <p className="bonjeon-lead">
        {shownName}
        <GenrankOut href={genrankCategoryUrl(category.key)} label={t("ariaCategory", { name: shownName })} /> ·{" "}
        {t("bonjeonLead", { edition: `${formatEdition(locale, data.weekStart)} ${t("edition")}`, year: data.year })}
      </p>
      {data.staleAt ? <p className="stale-line">{t("staleMachine")}</p> : null}
      {!category.live ? <p className="stale-line">{t("staleBonjeon")}</p> : null}

      <div className="bonjeon-tabs">
        {data.categories.map((item) => (
          <button key={item.key} className={`paper-tab${item.key === category.key ? " on" : ""}`} type="button" onClick={() => chooseCategory(item.key)}>
            {categoryTab(locale, item.key, item.tab)}
          </button>
        ))}
      </div>

      {discovery ? (
        <section className="home-discovery" aria-label={t("localDiscoverAria")}>
          <p className="discovery-line">{discovery}</p>
          <p className="discovery-note">
            {t("bonjeonWeekRank", { name: shownName })}
            <GenrankOut href={genrankCategoryUrl(category.key)} label={t("ariaCategory", { name: shownName })} /> · {t("bonjeonFtcCalc", { year: data.year, rate: Math.round(margin * 100) })}
          </p>
        </section>
      ) : null}

      {logBrands.length ? (
        <div className="log-chips">
          <p>{t("bonjeonLogBrands")}</p>
          <div>
            {logBrands.map((brand) => (
              <button key={brand.id} className="chip" type="button" onClick={() => pickBrand(brand.id)}>
                {brand.name}
              </button>
            ))}
          </div>
        </div>
      ) : logBrandIds.length ? (
        <div className="log-chips">
          <p>{t("bonjeonLogEmpty")}</p>
          <div>
            <Link className="chip" href="/claw">
              {t("bonjeonBackClaw")}
            </Link>
          </div>
        </div>
      ) : null}

      <div className="bonjeon-picks">
        <label>
          {t("leftBrand")}
          <select value={left.id} onChange={(event) => setLeftId(event.target.value)}>
            {category.brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
          <span className="stat">
            {t("rank", { rank: left.rank })}
            <GenrankOut href={left.genrankUrl} label={t("ariaAiRank", { name: left.name, rank: left.rank })} />
          </span>
        </label>
        <label>
          {t("rightBrand")}
          <select value={right.id} onChange={(event) => setRightId(event.target.value)}>
            {category.brands.map((brand) => (
              <option key={`r-${brand.id}`} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
          <span className="stat">
            {t("rank", { rank: right.rank })}
            <GenrankOut href={right.genrankUrl} label={t("ariaAiRank", { name: right.name, rank: right.rank })} />
          </span>
        </label>
      </div>

      <section className="bonjeon-alert">
        <p className="bonjeon-alert-kicker">{t("alertKicker")}</p>
        <div className="bonjeon-alert-grid">
          {[left, right].map((brand) => (
            <article key={brand.id}>
              <h2>
                {brand.name} <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
              </h2>
              <p className="bonjeon-badge stat">{t("transferBadge", { closed: brand.closed, changed: brand.nameChanged })}</p>
              <p className="stat">
                {t("exitExplain", {
                  stores: brand.franchiseCount.toLocaleString(locale === "ko" ? "ko-KR" : "en-US"),
                  exits: brand.exitCount.toLocaleString(locale === "ko" ? "ko-KR" : "en-US"),
                  per: perHundred(brand.exitRate),
                  rate: pct(brand.exitRate),
                })}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bonjeon-compare">
        {[left, right].map((brand) => {
          const months = paybackMonths(brand.startupThousand, brand.avgSalesThousand, margin);
          const startupWon = brand.startupThousand * 1000;
          return (
            <article key={`c-${brand.id}`} className="bonjeon-card">
              <p className="bonjeon-rank">
                {shownName}
                <GenrankOut href={genrankCategoryUrl(category.key)} label={t("ariaCategory", { name: shownName })} />
                {" · "}
                {t("aiRank", { rank: brand.rank })}
                <GenrankOut short href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
                {brand.previousRank ? (
                  <>
                    {" · "}
                    {t("lastWeek", { rank: brand.previousRank })}
                    <GenrankOut short href={brand.genrankUrl} label={t("ariaLastWeek", { name: brand.name })} />
                  </>
                ) : null}
                {brand.historyRank && brand.historyWeek ? (
                  <>
                    {" · "}
                    {formatEdition(locale, brand.historyWeek)} {t("rank", { rank: brand.historyRank })}
                    <GenrankOut short href={brand.genrankUrl} label={t("ariaHistory", { name: brand.name })} />
                  </>
                ) : null}
              </p>
              <h2>
                {brand.name}
                <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
              </h2>
              <div className="bonjeon-meter">
                <span>{t("aiInterest")}</span>
                <i style={{ width: `${Math.max(8, 100 - (brand.rank - 1) * 4)}%` }} />
                <b className="stat">
                  {t("rank", { rank: brand.rank })}
                  <GenrankOut short href={brand.genrankUrl} label={t("ariaAiRank", { name: brand.name, rank: brand.rank })} />
                </b>
              </div>
              <div className="bonjeon-meter exit">
                <span>{t("retention")}</span>
                <i style={{ width: `${Math.min(100, Math.max(6, brand.exitRate * 100))}%` }} />
                <b className="stat">{exitLabelText(locale, brand.exitLabel)}</b>
              </div>
              <p className="bonjeon-exit-line stat">
                {t("exitLine", { rate: pct(brand.exitRate), closed: brand.closed, changed: brand.nameChanged, exits: brand.exitCount })}
              </p>
              <p className="stat">{t("payback", { months: formatMonths(locale, months) })}</p>
              <p className="stat">
                {t("startupLine", {
                  cost: formatManwon(locale, brand.startupThousand),
                  budget: budgetFree ? t("budgetFreeState") : startupWon <= budget ? t("budgetIn") : t("budgetOver"),
                })}
              </p>
              <button className="paper-btn" type="button" onClick={() => saveWatch(brand)}>
                {t("saveWatch")}
              </button>
            </article>
          );
        })}
      </section>

      <section className="bonjeon-sources">
        <h2>{t("sourceHeading")}</h2>
        <div className="bonjeon-source-grid">
          <div>
            <p className="fact-label">{t("citationHeading")}</p>
            {category.citations.length ? (
              category.citations.map((item) => (
                <p key={`${item.domain}-${item.title}`}>
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      {item.domain} · {item.title}
                    </a>
                  ) : (
                    `${item.domain} · ${item.title}`
                  )}
                </p>
              ))
            ) : (
              <p>{t("citationsFail")}</p>
            )}
          </div>
          <div>
            <p className="fact-label">{t("ftcYear", { year: data.year })}</p>
            <p>{t("ftcLine", { name: left.name, closed: left.closed, changed: left.nameChanged, stores: left.franchiseCount.toLocaleString(locale === "ko" ? "ko-KR" : "en-US") })}</p>
            <p>{t("ftcLine", { name: right.name, closed: right.closed, changed: right.nameChanged, stores: right.franchiseCount.toLocaleString(locale === "ko" ? "ko-KR" : "en-US") })}</p>
          </div>
        </div>
      </section>

      <section id="bonjeon-questions" className="bonjeon-questions print-pack">
        <h2>{t("questionsTitle")}</h2>
        <ol className="question-list">
          {questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
        <div className="question-actions">
          <button
            className="paper-btn"
            type="button"
            onClick={async () => {
              const text = questions.map((item, index) => `${index + 1}. ${item}`).join("\n");
              try {
                await navigator.clipboard.writeText(text);
                setCopiedQuestions(true);
              } catch {
                setCopiedQuestions(false);
              }
            }}
          >
            {copiedQuestions ? t("questionsCopied") : t("questionsCopy")}
          </button>
          <button className="paper-btn" type="button" onClick={() => window.print()}>
            {t("print")}
          </button>
        </div>
      </section>

      <section id="bonjeon-budget" className="bonjeon-budget">
        <p>
          {budgetFree ? t("allBrands") : t("budgetList")} · {shownName}
          <GenrankOut href={genrankCategoryUrl(category.key)} label={t("ariaCategory", { name: shownName })} /> · {formatEdition(locale, data.weekStart)} {t("edition")}
        </p>
        {affordable.length ? (
          <ul>
            {affordable.map((brand) => (
              <li key={brand.id}>
                {brand.name} · {t("rank", { rank: brand.rank })}
                <GenrankOut short href={brand.genrankUrl} label={t("ariaAiRank", { name: brand.name, rank: brand.rank })} /> · {t("payback", { months: formatMonths(locale, paybackMonths(brand.startupThousand, brand.avgSalesThousand, margin)) })}
              </li>
            ))}
          </ul>
        ) : (
          <DataStatusNotice status="empty" message={t("budgetNone")}>
            <button className="soft-btn" type="button" onClick={() => setBudgetFree(true)}>
              {t("budgetFree")}
            </button>
          </DataStatusNotice>
        )}
      </section>

      <section className="bonjeon-controls">
        <div className="budget-row">
          <label className="stat">
            {t("budgetLabel", { amount: formatWon(locale, budget) })}
            <input
              className="bonjeon-range"
              type="range"
              min={30000000}
              max={4000000000}
              step={10000000}
              value={budget}
              style={{ ["--fill" as string]: budgetFill }}
              onChange={(event) => setBudget(Number(event.target.value))}
            />
          </label>
          <button className={`budget-free${budgetFree ? " on" : ""}`} type="button" aria-pressed={budgetFree} onClick={() => setBudgetFree((value) => !value)}>
            {t("budgetFree")}
          </button>
        </div>
        <div className="margin-picks" role="group" aria-label={t("marginAria")}>
          <p className="stat">{t("marginLabel", { rate: Math.round(margin * 100) })}</p>
          {[0.1, 0.15, 0.2, 0.25].map((value) => (
            <button
              key={value}
              className={`margin-btn${margin === value ? " on" : ""}`}
              type="button"
              aria-pressed={margin === value}
              onClick={() => setMargin(value)}
            >
              {Math.round(value * 100)}%
            </button>
          ))}
        </div>
        <p>{t("formula")}</p>
      </section>

      {rankMoves.length ? (
        <section className="bonjeon-watch">
          <h2>{t("watchTitle")}</h2>
          <p>{t("watchLead", { saved: formatEdition(locale, watch?.weekStart || ""), current: formatEdition(locale, data.weekStart) })}</p>
          <ul>
            {rankMoves.map((item) => {
              const href = item.genrankUrl || genrankBrandUrl(item.id);
              return (
                <li key={item.id}>
                  {item.name}: {t("savedRank", { rank: item.rank })}
                  <GenrankOut href={href} label={t("ariaSavedRank", { name: item.name })} />
                  {item.currentRank ? (
                    <>
                      {" · "}
                      {t("thisWeekRank", { rank: item.currentRank })}
                      <GenrankOut short href={href} label={t("ariaThisWeek", { name: item.name })} />
                    </>
                  ) : (
                    ` · ${t("missingRank")}`
                  )}
                  {item.delta == null ? "" : item.delta === 0 ? ` · ${t("rankSame")}` : item.delta > 0 ? ` · ${t("rankUp", { n: item.delta })}` : ` · ${t("rankDown", { n: Math.abs(item.delta) })}`}
                </li>
              );
            })}
          </ul>
        </section>
      ) : watch?.items.length ? (
        <section className="bonjeon-watch">
          <h2>{t("savedTitle")}</h2>
          <p>{t("savedLead", { edition: formatEdition(locale, watch.weekStart) })}</p>
          <ul>
            {watch.items.map((item) => (
              <li key={item.id}>
                {item.name} · {t("savedItem", { rank: item.rank })}
                <GenrankOut href={item.genrankUrl || genrankBrandUrl(item.id)} label={t("ariaPage", { name: item.name })} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="fine">
        <a href={genrankCategoryUrl(category.key)} {...GENRANK_LINK}>
          GenRank.com {shownName}
        </a>{" "}
        <GenrankOut href={genrankCategoryUrl(category.key)} label={t("ariaCategory", { name: shownName })} />
        {" · "}
        {t("ftcDoc", { year: data.year })} · {t("sourceLine")}
      </p>
    </div>
  );
}
