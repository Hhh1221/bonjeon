"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { formatEdition, formatWon } from "@/lib/i18n";
import { pickIndex, updownLine, type GameBrand, type GamePayload } from "@/lib/games";
import { noteText, uiCategoryName } from "@/lib/uiCopy";
import { bonjeonPath } from "@/lib/urls";

const COMBO_KEY = "rankvillage:updown-combo";

function questionOf(
  brand: GameBrand,
  locale: Parameters<typeof formatWon>[0],
  t: (key: "updownQuestion", vars?: Record<string, string | number>) => string,
) {
  const line = updownLine(brand.startupThousand);
  return {
    line,
    text: t("updownQuestion", {
      category: uiCategoryName(locale, brand.categoryKey, brand.categoryName),
      rank: brand.rank,
      name: brand.name,
      line: formatWon(locale, line * 1000),
    }),
    higher: brand.startupThousand > line,
  };
}

export function UpdownBoard({ data, note }: { data: GamePayload | null; note: string }) {
  const { locale, t } = useLocale();
  const brands = data?.brands || [];
  const first = brands.length ? brands[pickIndex(data?.weekStart || "week", brands.length)] : null;
  const [brand, setBrand] = useState<GameBrand | null>(first);
  const [picked, setPicked] = useState<"higher" | "lower" | null>(null);
  const [combo, setCombo] = useState(0);
  const question = useMemo(() => (brand ? questionOf(brand, locale, t) : null), [brand, locale, t]);

  useEffect(() => {
    const stored = Number(window.sessionStorage.getItem(COMBO_KEY) || "0");
    if (Number.isFinite(stored) && stored > 0) setCombo(stored);
  }, []);

  function choose(answer: "higher" | "lower") {
    if (!question || picked) return;
    const correct = (answer === "higher") === question.higher;
    const next = correct ? combo + 1 : 0;
    setPicked(answer);
    setCombo(next);
    window.sessionStorage.setItem(COMBO_KEY, String(next));
  }

  function nextBrand() {
    if (!brands.length || !brand) return;
    const pool = brands.filter((item) => item.id !== brand.id || item.categoryKey !== brand.categoryKey);
    const next = pool[Math.floor(Math.random() * pool.length)] || brand;
    setBrand(next);
    setPicked(null);
  }

  const correct = picked != null && question != null && (picked === "higher") === question.higher;

  return (
    <main className="bonjeon-page rumor-page game-page">
      <h1>{t("updownTitle")}</h1>
      <p className="rumor-sub">{t("updownLead")} 출처: GenRank.com</p>
      <p className="vs-badge">{t("vsStreak", { n: combo })}</p>
      {note || !data || !brand || !question ? (
        <div className="rumor-section empty-note">
          <p>{noteText(locale, note) || t("updownEmpty")}</p>
          <Link className="soft-btn" href="/bonjeon">
            {t("updownBackBonjeon")}
          </Link>
        </div>
      ) : (
        <>
          <section className="rumor-section">
            <h2>
              {question.text}
              <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
            </h2>
            <div className="updown-picks">
              <button className={`vs-card${picked === "higher" ? " is-picked" : ""}${picked && question.higher ? " is-correct" : ""}${picked === "higher" && !correct ? " is-wrong" : ""}`} type="button" onClick={() => choose("higher")}>
                {t("updownHigher")}
              </button>
              <button className={`vs-card${picked === "lower" ? " is-picked" : ""}${picked && !question.higher ? " is-correct" : ""}${picked === "lower" && !correct ? " is-wrong" : ""}`} type="button" onClick={() => choose("lower")}>
                {t("updownLower")}
              </button>
            </div>
          </section>
          {picked ? (
            <section className="rumor-section">
              <p className={`vs-result${correct ? " is-correct" : " is-wrong"}`}>{correct ? t("vsCorrect") : t("vsWrong")}</p>
              <p>
                {t("updownCost", { name: brand.name, year: brand.year, cost: formatWon(locale, brand.startupThousand * 1000) })}
                <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
              </p>
              <p>{t("updownPayback", { months: Math.round(brand.months) })}</p>
              <p>{t("updownExit", { rate: (brand.exitRate * 100).toFixed(1) })}</p>
              <p className="rumor-meta">{formatEdition(locale, data.weekStart)}</p>
              <div className="next-actions">
                <button className="primary-btn" type="button" onClick={nextBrand}>
                  {t("updownNext")}
                </button>
                <Link className="soft-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
                  {t("updownGoBonjeon")}
                </Link>
                <Link className="soft-btn" href="/gap">
                  {t("updownGoGap")}
                </Link>
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
