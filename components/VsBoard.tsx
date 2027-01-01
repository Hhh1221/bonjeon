"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import type { BonjeonBrand } from "@/lib/bonjeonCalc";
import type { CatalogCategory } from "@/lib/categories";
import { findPaybackReversal } from "@/lib/discovery";
import { formatEdition } from "@/lib/i18n";
import { saveVillageLog } from "@/lib/villageLog";
import type { VsBrandCard, VsRound } from "@/lib/vs";
import {
  discoveryText,
  mentionLine,
  noteText,
  rankDeltaText,
  uiCategoryName,
  vsQuestionText,
  vsReasonLine,
  vsRevealLine,
} from "@/lib/uiCopy";
import { GENRANK_LINK } from "@/lib/urls";

const STREAK_KEY = "rankvillage:vs-streak";
const ROUND_SIZE = 3;

interface RoundNote {
  ask: VsRound["ask"];
  correct: boolean;
  citations: string[];
  brandIds: string[];
}

function sharePath(round: VsRound) {
  const params = new URLSearchParams({
    category: round.categoryKey,
    left: round.left.id,
    right: round.right.id,
    ask: round.ask,
  });
  return `/vs?${params.toString()}`;
}

function citedDomains(brands: VsBrandCard[]) {
  return [...new Set(brands.flatMap((brand) => brand.citations).filter(Boolean))].slice(0, 4);
}

export function VsBoard({
  initial,
  catalog,
  bonjeonBrandsLater,
}: {
  initial: VsRound;
  catalog: CatalogCategory[];
  bonjeonBrandsLater: Promise<BonjeonBrand[]>;
}) {
  const { locale, t } = useLocale();
  const [round, setRound] = useState(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const [streak, setStreak] = useState(0);
  const [questionNo, setQuestionNo] = useState(1);
  const [notes, setNotes] = useState<RoundNote[]>([]);
  const loadingRef = useRef(false);
  const [bonjeonBrands, setBonjeonBrands] = useState<BonjeonBrand[]>([]);
  const categories = catalog.length ? catalog : initial.catalog;
  const shownCategory = uiCategoryName(locale, round.categoryKey, round.categoryName);

  useEffect(() => {
    const stored = Number(window.sessionStorage.getItem(STREAK_KEY) || "0");
    if (Number.isFinite(stored) && stored > 0) setStreak(stored);
  }, []);

  useEffect(() => {
    let active = true;
    bonjeonBrandsLater.then(
      (brands) => {
        if (active) setBonjeonBrands(brands);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [bonjeonBrandsLater]);

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return sharePath(round);
    return `${window.location.origin}${sharePath(round)}`;
  }, [round]);

  function remember(brand: VsBrandCard) {
    saveVillageLog({
      category: round.categoryKey,
      brandId: brand.id,
      brandName: brand.name,
      savedRank: brand.rank,
      savedEdition: round.weekStart,
      source: "vs",
      savedAt: new Date().toISOString(),
    });
  }

  /** 대결은 브랜드 id, 출처 문제는 도메인을 받는다. */
  function choose(choice: string) {
    if (picked || loadingRef.current) return;
    const shown = round.source ? [round.left] : [round.left, round.right];
    setPicked(choice);
    shown.forEach(remember);
    const correct = Boolean(round.winnerId && choice === round.winnerId);
    const next = correct ? streak + 1 : 0;
    setStreak(next);
    window.sessionStorage.setItem(STREAK_KEY, String(next));
    setNotes((prev) => [
      ...prev,
      {
        ask: round.ask,
        correct,
        citations: round.source ? [round.source.answer] : citedDomains(shown),
        brandIds: shown.map((brand) => brand.id),
      },
    ]);
  }

  /** 새 문제를 받은 뒤에만 번호와 답을 바꾼다. 실패하면 지금 문제와 기록을 그대로 둔다. */
  async function loadRound(category: string, seed: string, resetRound = false) {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setNote("");
    const askSource = !resetRound && !notes.some((item) => item.ask === "source");
    try {
      const response = await fetch(
        `/api/vs-round?category=${encodeURIComponent(category)}&seed=${encodeURIComponent(seed)}${askSource ? "&ask=source" : ""}`,
      );
      const data = (await response.json()) as VsRound & { ok?: boolean; message?: string };
      if (!response.ok || data.ok === false) {
        setNote(data.message || t("vsFail"));
        return;
      }
      setRound({ ...data, catalog: categories });
      setPicked(null);
      setCopied(false);
      if (resetRound) {
        setQuestionNo(1);
        setNotes([]);
      } else {
        setQuestionNo((value) => value + 1);
      }
    } catch {
      setNote(t("vsFail"));
    } finally {
      loadingRef.current = false;
    }
  }

  async function goNext() {
    await loadRound(round.categoryKey, `${Date.now()}`, questionNo >= ROUND_SIZE);
  }

  const shareLabel = round.source ? t("vsShareSource") : t("vsShareDuel");

  async function copyShare() {
    const text = `${shareLabel} ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const answered = Boolean(picked);
  const correct = picked != null && round.winnerId != null && picked === round.winnerId;
  const finished = answered && questionNo >= ROUND_SIZE && notes.length >= ROUND_SIZE;
  const score = notes.filter((item) => item.correct).length;
  const summaryCitations = [...new Set(notes.flatMap((item) => item.citations))].slice(0, 4);
  const seenIds = new Set(notes.flatMap((item) => item.brandIds));
  const categoryBrands = bonjeonBrands.filter((brand) => brand.categoryKey === round.categoryKey);
  const seenBrands = categoryBrands.filter((brand) => seenIds.has(brand.id));
  const discovery = discoveryText(locale, findPaybackReversal(seenBrands) ? seenBrands : categoryBrands);
  const edition = formatEdition(locale, round.weekStart);

  return (
    <main className="vs-page">
      <div className="vs-badges">
        <span className="vs-badge">{questionNo}/{ROUND_SIZE}</span>
        <span className="vs-badge">{t("vsStreak", { n: streak })}</span>
        <span className="vs-badge">
          {shownCategory}
          <GenrankOut short href={round.categoryUrl} label={t("ariaCategory", { name: shownCategory })} />
        </span>
      </div>
      <p className="vs-kicker">
        {round.source ? t("vsLeadSource", { weeks: round.source.weeks }) : t("vsLeadEdition", { edition })}
      </p>
      <h1>{vsQuestionText(locale, round)}</h1>
      {round.source ? (
        <div className="vs-sources">
          {round.source.options.map((domain) => (
            <button
              key={domain}
              className={`vs-card${picked === domain ? " is-picked" : ""}${answered && round.winnerId === domain ? " is-answer" : ""}${answered && picked === domain ? (correct ? " is-correct" : " is-wrong") : ""}`}
              type="button"
              onClick={() => choose(domain)}
            >
              <strong>{domain}</strong>
              <span>{!answered ? t("vsPickSource") : domain === round.winnerId ? t("vsCorrect") : picked === domain ? t("vsPickedSource") : t("vsOtherOption")}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="vs-picks">
          {[round.left, round.right].map((brand, index) => (
            <div key={brand.id} className="vs-pick-wrap">
              {index === 1 ? <span className="vs-mark">VS</span> : null}
              <button
                className={`vs-card${picked === brand.id ? " is-picked" : ""}${answered && round.winnerId === brand.id ? " is-answer" : ""}${answered && picked === brand.id ? (correct ? " is-correct" : " is-wrong") : ""}`}
                type="button"
                onClick={() => choose(brand.id)}
              >
                <strong>{brand.name}</strong>
                {answered ? (
                  <span>
                    {t("vsCardReveal", {
                      rank: brand.rank,
                      mention: mentionLine(locale, brand.mentionTotal, brand.mentionHit),
                      delta: rankDeltaText(locale, brand.previousRank, brand.rank),
                    })}
                  </span>
                ) : (
                  <span>{t("vsPickBrand")}</span>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {answered ? (
        <section className="vs-reveal">
          <p className={`vs-result${correct ? " is-correct" : " is-wrong"}`}>
            {correct ? t("vsCorrect") : round.winnerId ? t("vsWrong") : t("vsCheck")} · {vsReasonLine(locale, round)}
          </p>
          {(round.source ? [] : [round.left, round.right]).map((brand) => (
            <article key={`reveal-${brand.id}`}>
              <h2>
                <a href={brand.genrankUrl} {...GENRANK_LINK}>
                  {brand.name}
                </a>
                <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
              </h2>
              <p>{vsRevealLine(locale, brand)}</p>
              <p>{t("vsCited", { list: brand.citations.length ? brand.citations.join(", ") : t("vsCitedNone") })}</p>
            </article>
          ))}
          {finished ? (
            <section className="vs-summary">
              <h2>{t("vsResultTitle")}</h2>
              <p>{t("vsScore", { score })}</p>
              {summaryCitations.length ? <p>{t("vsCitedList", { list: summaryCitations.join(", ") })}</p> : null}
              {discovery ? <p className="discovery-line">{discovery}</p> : null}
              <div className="next-actions">
                <Link className="primary-btn" href="/roulette">
                  {t("vsGoRoulette")}
                </Link>
                <Link className="soft-btn" href="/bonjeon">
                  {t("vsGoBonjeon")}
                </Link>
              </div>
            </section>
          ) : null}
          <div className="vs-actions">
            <button className="vs-next" type="button" onClick={() => void goNext()}>
              {finished ? t("vsAgain") : t("vsNext")}
            </button>
            <button className="home-copy-btn" type="button" onClick={() => void copyShare()}>
              {copied ? t("vsCopied") : shareLabel}
            </button>
          </div>
        </section>
      ) : null}

      <div className="vs-toolbar">
        <label>
          {t("vsCategory")}
          <select
            value={round.categoryKey}
            onChange={(event) => {
              void loadRound(event.target.value, `${event.target.value}:${Date.now()}`, true);
            }}
          >
            {categories.map((item) => (
              <option key={item.key} value={item.key}>
                {uiCategoryName(locale, item.key, item.name)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="home-copy-btn"
          type="button"
          onClick={() => {
            const next = categories[Math.floor(Math.random() * categories.length)];
            if (next) void loadRound(next.key, `${next.key}:${Date.now()}`, true);
          }}
        >
          {t("vsRandom")}
        </button>
      </div>
      {note ? (
        <div className="empty-note" role="status">
          <p>{noteText(locale, note)} {t("vsKeep")}</p>
          <button className="soft-btn" type="button" onClick={() => void loadRound("places-cafes", `places-cafes:${Date.now()}`, true)}>
            {t("vsBackCafe")}
          </button>
        </div>
      ) : null}
      <p className="fine">
        {round.citations.length && (!round.source || answered) ? t("vsCitePrefix", { list: round.citations.join(", ") }) : ""}
        <a href={round.categoryUrl} {...GENRANK_LINK}>
          {t("vsOriginal")}
        </a>
        <GenrankOut href={round.categoryUrl} label={t("ariaCategory", { name: shownCategory })} /> · 출처: GenRank.com
      </p>
    </main>
  );
}
