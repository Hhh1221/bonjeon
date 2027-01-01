"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { formatEdition, formatWon } from "@/lib/i18n";
import { BUDGETS, type GameBrand, type GamePayload } from "@/lib/games";
import { noteText, uiCategoryName } from "@/lib/uiCopy";
import { bonjeonPath } from "@/lib/urls";

const SPIN_MS = 1200;

function Receipt({ brand, budget, edition }: { brand: GameBrand; budget: number; edition: string }) {
  const { locale, t } = useLocale();
  const shownCategory = uiCategoryName(locale, brand.categoryKey, brand.categoryName);
  const gap = budget - brand.startupThousand;
  return (
    <article className="receipt-card">
      <p className="receipt-kicker">{t("receiptTitle")}</p>
      <h2>{brand.name}</h2>
      <p>
        {t("receiptRank", { category: shownCategory, rank: brand.rank, edition })}
        <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
      </p>
      <dl>
        <div>
          <dt>{t("receiptFtc", { year: brand.year })}</dt>
          <dd>{formatWon(locale, brand.startupThousand * 1000)}</dd>
        </div>
        <div>
          <dt>{t("receiptBudget")}</dt>
          <dd>{formatWon(locale, budget * 1000)}</dd>
        </div>
      </dl>
      <p className="receipt-budget">
        {gap >= 0 ? t("receiptBudgetIn", { amount: formatWon(locale, gap * 1000) }) : t("receiptBudgetOver", { amount: formatWon(locale, -gap * 1000) })}
      </p>
      <p>{t("receiptPayback", { months: Math.round(brand.months) })}</p>
      <p>
        {t("receiptExit", {
          rate: (brand.exitRate * 100).toFixed(1),
          closed: brand.closed.toLocaleString(locale === "ko" ? "ko-KR" : "en-US"),
          changed: brand.nameChanged.toLocaleString(locale === "ko" ? "ko-KR" : "en-US"),
        })}
      </p>
      <p className="rumor-meta">{t("receiptNote")}</p>
    </article>
  );
}

export function RouletteBoard({ data, note }: { data: GamePayload | null; note: string }) {
  const { locale, t } = useLocale();
  const brands = data?.brands || [];
  const [budget, setBudget] = useState<(typeof BUDGETS)[number]["thousand"]>(100_000);
  const [brand, setBrand] = useState<GameBrand | null>(brands[0] || null);
  const [spun, setSpun] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reel, setReel] = useState({ category: brands[0]?.categoryName || "", name: brands[0]?.name || "" });
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function spin() {
    if (!brands.length || spinning) return;
    const next = brands[Math.floor(Math.random() * brands.length)];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSpun(true);
    if (reduce) {
      setBrand(next);
      setReel({ category: next.categoryName, name: next.name });
      return;
    }
    setSpinning(true);
    const started = Date.now();
    const tick = () => {
      const flash = brands[Math.floor(Math.random() * brands.length)];
      setReel({ category: flash.categoryName, name: flash.name });
      if (Date.now() - started < SPIN_MS) {
        timer.current = window.setTimeout(tick, 70);
        return;
      }
      setBrand(next);
      setReel({ category: next.categoryName, name: next.name });
      setSpinning(false);
    };
    tick();
  }

  return (
    <main className="bonjeon-page rumor-page game-page">
      <h1>{t("rouletteTitle")}</h1>
      <p className="rumor-sub">{t("rouletteLead")}</p>
      {note || !data || !brand ? (
        <div className="rumor-section empty-note">
          <p>{noteText(locale, note) || t("rouletteEmpty")}</p>
          <Link className="soft-btn" href="/bonjeon">
            {t("rouletteBackBonjeon")}
          </Link>
        </div>
      ) : (
        <>
          <div className="budget-row" role="group" aria-label={t("rouletteBudgetAria")}>
            {BUDGETS.map((item) => (
              <button
                key={item.thousand}
                className={`rumor-tab${budget === item.thousand ? " on" : ""}`}
                type="button"
                aria-pressed={budget === item.thousand}
                onClick={() => setBudget(item.thousand)}
              >
                {formatWon(locale, item.thousand * 1000)}
              </button>
            ))}
          </div>
          <div className={`slot-window${spinning ? " is-spinning" : ""}`} aria-live="polite">
            <p>{uiCategoryName(locale, brands.find((item) => item.categoryName === reel.category)?.categoryKey || "", reel.category)}</p>
            <strong>{reel.name}</strong>
          </div>
          <button className="primary-btn" type="button" onClick={spin} disabled={spinning}>
            {spinning ? t("rouletteSpinning") : spun ? t("rouletteSpinAgain") : t("rouletteSpin")}
          </button>
          {spinning ? null : <Receipt brand={brand} budget={budget} edition={formatEdition(locale, data.weekStart)} />}
          {spinning ? null : (
            <div className="next-actions">
              <Link className="primary-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
                {t("rouletteGoBonjeon")}
              </Link>
              <Link className="soft-btn" href="/updown">
                {t("rouletteGoUpdown")}
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
