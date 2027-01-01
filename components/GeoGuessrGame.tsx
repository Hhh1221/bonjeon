"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { copyText } from "@/components/CopyQuestionsButton";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { useModalPresence } from "@/components/modalPresence";
import type { GeoGuessResult, GeoRoundClues } from "@/lib/geoguessr";
import type { GeoPin, GeoZone } from "@/lib/regionGeo";

const FILTERS: Array<{ id: "all" | GeoZone; label: "geoFilterAll" | "geoFilterCapital" | "geoFilterYeongnam" | "geoFilterHonam" | "geoFilterRest" }> = [
  { id: "all", label: "geoFilterAll" },
  { id: "capital", label: "geoFilterCapital" },
  { id: "yeongnam", label: "geoFilterYeongnam" },
  { id: "honam", label: "geoFilterHonam" },
  { id: "rest", label: "geoFilterRest" },
];

type HintId = "weather" | "price" | "photo";

const HINT_MAX = 150;
const HINT_COST = 50;
const BEST_KEY = "rankvillage:geo-best:v1";

function pinPoint(lat: number, lng: number) {
  const x = ((lng - 125.7) / (129.8 - 125.7)) * 248 + 26;
  const y = ((38.85 - lat) / (38.85 - 33.05)) * 330 + 22;
  return { x, y };
}

function gradeKey(total: number): "geoGradeHigh" | "geoGradeMid" | "geoGradeLow" | "geoGradeStart" {
  if (total >= 4000) return "geoGradeHigh";
  if (total >= 2800) return "geoGradeMid";
  if (total >= 1600) return "geoGradeLow";
  return "geoGradeStart";
}

function placeLabel(sido: string, nameKo: string) {
  return sido === nameKo ? nameKo : `${sido} ${nameKo}`;
}

function hintBonusOf(opened: HintId[]) {
  return Math.max(0, HINT_MAX - opened.length * HINT_COST);
}

function monthDay(seed: string) {
  const parts = seed.split("-");
  return { m: String(Number(parts[1] || "1")), d: String(Number(parts[2] || "1")) };
}

function dailyRoundSeed(dailySeed: string, round: number) {
  return round <= 1 ? dailySeed : `${dailySeed}-${round}`;
}

function naverMapHref(place: string, shop: string) {
  return `https://map.naver.com/p/search/${encodeURIComponent(`${place} ${shop}`)}`;
}

export function GeoGuessrGame({
  initial,
  pins,
  dailySeed,
}: {
  initial: GeoRoundClues;
  pins: GeoPin[];
  dailySeed: string;
}) {
  const { t } = useLocale();
  const [clues, setClues] = useState(initial);
  const [mode, setMode] = useState<"daily" | "practice">("daily");
  const [best, setBest] = useState(0);
  const [filter, setFilter] = useState<"all" | GeoZone>("all");
  const [picked, setPicked] = useState("");
  const [result, setResult] = useState<GeoGuessResult | null>(null);
  const [roundScore, setRoundScore] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [openedHints, setOpenedHints] = useState<HintId[]>([]);
  const [shownHint, setShownHint] = useState<"weather" | "price" | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [portalReady, setPortalReady] = useState(false);
  const slow = useSlowFlag(busy);
  const photoModal = useModalPresence(photoOpen);

  const visible = useMemo(() => pins.filter((pin) => filter === "all" || pin.zone === filter), [filter, pins]);
  const total = scores.reduce((sum, value) => sum + value, 0);
  const liveBonus = hintBonusOf(openedHints);
  const liveScore = total;
  const guessPin = pins.find((pin) => pin.regionId === picked);
  const answerPoint = result ? pinPoint(result.lat, result.lng) : null;
  const guessPoint = guessPin ? pinPoint(guessPin.lat, guessPin.lng) : null;

  useEffect(() => {
    setPortalReady(true);
    const saved = Number(window.localStorage.getItem(BEST_KEY) || "0");
    if (Number.isFinite(saved) && saved > 0) setBest(saved);
  }, []);

  useEffect(() => {
    if (!result || scores.length < 5) return;
    const nextBest = Math.max(best, total);
    if (nextBest <= best) return;
    setBest(nextBest);
    window.localStorage.setItem(BEST_KEY, String(nextBest));
  }, [best, result, scores.length, total]);

  useEffect(() => {
    if (!photoOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhotoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photoOpen]);

  function markHint(id: HintId) {
    setOpenedHints((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  function toggleHint(id: HintId) {
    if (result) return;
    markHint(id);
    if (id === "photo") {
      setPhotoOpen(true);
      setShownHint(null);
      return;
    }
    setShownHint((prev) => (prev === id ? null : id));
  }

  async function confirmPin() {
    if (!picked || result || busy) return;
    setBusy(true);
    setFetchError("");
    try {
      const response = await fetch("/api/geoguessr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: clues.token, guessId: picked }),
      });
      const data = (await response.json()) as { ok: boolean; data?: GeoGuessResult; message?: string };
      if (!data.ok || !data.data) {
        setFetchError(data.message || t("geoGuessFail"));
        return;
      }
      const scored = data.data.score + hintBonusOf(openedHints);
      setResult(data.data);
      setRoundScore(scored);
      setUsed((prev) => [...prev, data.data!.answerId]);
      setScores((prev) => [...prev, scored]);
      setPhotoOpen(false);
      setShownHint(null);
    } catch {
      setFetchError(t("geoGuessFail"));
    } finally {
      setBusy(false);
    }
  }

  async function nextRound() {
    if (busy || scores.length >= 5) return;
    setBusy(true);
    setFetchError("");
    try {
      const next = clues.round + 1;
      const params = new URLSearchParams({
        round: String(next),
        used: used.join(","),
        seed: mode === "daily" ? dailyRoundSeed(dailySeed, next) : `${Date.now()}-${next}`,
      });
      const response = await fetch(`/api/geoguessr?${params.toString()}`);
      const data = (await response.json()) as { ok: boolean; data?: GeoRoundClues };
      if (!data.ok || !data.data) {
        setFetchError(t("geoGuessFail"));
        return;
      }
      setClues(data.data);
      setPicked("");
      setResult(null);
      setRoundScore(0);
      setOpenedHints([]);
      setShownHint(null);
      setPhotoOpen(false);
      setCopyNote("");
      setFilter("all");
    } catch {
      setFetchError(t("geoGuessFail"));
    } finally {
      setBusy(false);
    }
  }

  async function copyResult() {
    const text = `${t("geoCopyTitle")}\n${t("geoDailyChallenge", monthDay(dailySeed))}\n${t("geoTotal", { score: total })}\n${t(gradeKey(total))}\n출처: GenRank.com`;
    const ok = await copyText(text);
    setCopyNote(ok ? t("geoCopyDone") : t("geoCopyFail"));
  }

  function restart() {
    window.location.reload();
  }

  async function startPractice() {
    if (busy) return;
    setBusy(true);
    setFetchError("");
    try {
      const params = new URLSearchParams({
        round: "1",
        seed: `${Date.now()}-practice`,
      });
      const response = await fetch(`/api/geoguessr?${params.toString()}`);
      const data = (await response.json()) as { ok: boolean; data?: GeoRoundClues };
      if (!data.ok || !data.data) {
        setFetchError(t("geoGuessFail"));
        return;
      }
      setMode("practice");
      setClues(data.data);
      setPicked("");
      setResult(null);
      setRoundScore(0);
      setUsed([]);
      setScores([]);
      setOpenedHints([]);
      setShownHint(null);
      setPhotoOpen(false);
      setCopyNote("");
      setFilter("all");
    } catch {
      setFetchError(t("geoGuessFail"));
    } finally {
      setBusy(false);
    }
  }

  const weatherLine =
    clues.weather.tempC == null
      ? t("geoWeatherEmpty")
      : t("geoWeatherLine", {
          temp: clues.weather.tempC,
          label: clues.weather.label,
          humidity: clues.weather.humidity ?? "-",
        });
  const priceLine =
    clues.apt.avgEok == null ? t("geoPriceEmpty") : t("geoPriceLine", { price: clues.apt.avgEok, n: clues.apt.tradeCount });

  return (
    <main className={result ? "bonjeon-page geo-page is-result" : "bonjeon-page geo-page is-play"}>
      <h1 className="sr-only">{t("geoTitle")}</h1>

      {!result ? (
        <section className="geo-ask" aria-live="polite">
          <p className="geo-status">
            <span>{mode === "daily" ? t("geoDailyChallenge", monthDay(dailySeed)) : t("geoPracticeMode")}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t("geoBest")} {best}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t("geoRound", { n: clues.round })}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t("geoMyScore")} {liveScore}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t("geoHintBonus", { n: liveBonus })}</span>
          </p>
          <p className="geo-edition">
            {clues.editionLabel} · 출처: GenRank.com <GenrankOut href={clues.genrankHref} label={t("geoTitle")} />
          </p>
          <p className="geo-subline">{t("geoLeadLine")}</p>
          <p className="geo-question">{t("geoQuestion")}</p>
          {clues.shops.length ? (
            <ul className="geo-shop-chips">
              {clues.shops.map((shop) => (
                <li key={shop.genrankUrl + shop.name}>
                  <span className="geo-shop-chip">{shop.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <DataStatusNotice status="empty" message={t("geoNoShop")}>
              <button className="soft-btn" type="button" onClick={restart}>
                {t("geoAgain")}
              </button>
            </DataStatusNotice>
          )}
        </section>
      ) : null}

      <section className="geo-map-wrap">
        {!result ? (
          <div className="geo-filters" role="tablist" aria-label={t("geoMapAria")}>
            {FILTERS.map((item) => (
              <button
                key={item.id}
                className={filter === item.id ? "chip on" : "chip"}
                type="button"
                onClick={() => setFilter(item.id)}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
        ) : null}
        <div className="geo-map-stage">
          <svg className="geo-map" viewBox="0 0 300 380" role="img" aria-label={t("geoMapAria")}>
            <path
              className="geo-land"
              d="M78 78c18-22 48-28 78-18 22 8 40 6 62 18 28 16 42 40 38 68-2 22 16 40 18 64 2 28-10 52-8 78 8 16 4 36-12 46-18 12-28 8-46 20-16 10-28 8-48 16-22 8-48 2-62-16-12-16-8-34-22-48-16-16-28-28-24-50 4-20 18-30 16-50-6-20 2-40 18-52 12-10 10-28 12-46 2-16 0-24-10-30z"
            />
            <ellipse className="geo-land" cx="76" cy="326" rx="30" ry="18" />
            {result && answerPoint && guessPoint ? (
              <line className="geo-gap-line" x1={guessPoint.x} y1={guessPoint.y} x2={answerPoint.x} y2={answerPoint.y} />
            ) : null}
            {(result
              ? pins.filter((pin) => pin.regionId === picked || pin.regionId === result.answerId)
              : visible
            ).map((pin) => {
              const point = pinPoint(pin.lat, pin.lng);
              const on = picked === pin.regionId;
              const isAnswer = result?.answerId === pin.regionId;
              return (
                <g key={pin.regionId}>
                  <circle
                    className="geo-pin-hit"
                    cx={point.x}
                    cy={point.y}
                    r="14"
                    onClick={() => {
                      if (result) return;
                      setPicked(pin.regionId);
                    }}
                  />
                  <circle
                    className={isAnswer ? "geo-pin answer" : on ? "geo-pin on" : "geo-pin"}
                    cx={point.x}
                    cy={point.y}
                    r={on || isAnswer ? 8 : 6}
                  >
                    <title>{result ? placeLabel(pin.sido, pin.nameKo) : t("geoPinAria")}</title>
                  </circle>
                </g>
              );
            })}
          </svg>
          {result ? (
            <p className="geo-badge">{t("geoRoundBadge", { km: result.km, score: roundScore })}</p>
          ) : (
            <button className="primary-btn geo-confirm" type="button" onClick={confirmPin} disabled={!picked || busy}>
              {t("geoPick")}
            </button>
          )}
        </div>
      </section>

      {!result ? (
        <section className="geo-hints">
          <div className="geo-hint-row">
            <button
              className={openedHints.includes("weather") ? "geo-hint-pill on" : "geo-hint-pill"}
              type="button"
              onClick={() => toggleHint("weather")}
            >
              {t("geoHintWeather")}
            </button>
            <button
              className={openedHints.includes("price") ? "geo-hint-pill on" : "geo-hint-pill"}
              type="button"
              onClick={() => toggleHint("price")}
            >
              {t("geoHintPrice")}
            </button>
            <button
              className={openedHints.includes("photo") ? "geo-hint-pill on" : "geo-hint-pill"}
              type="button"
              onClick={() => toggleHint("photo")}
            >
              {t("geoHintPhoto")}
            </button>
          </div>
          {shownHint === "weather" ? (
            <p className="geo-hint-line">
              {weatherLine} <GenrankOut href={clues.questionUrl} label={t("geoHintWeather")} />
            </p>
          ) : null}
          {shownHint === "price" ? (
            <p className="geo-hint-line">
              {priceLine} <GenrankOut href={clues.questionUrl} label={t("geoHintPrice")} />
            </p>
          ) : null}
        </section>
      ) : null}

      {slow ? <DataStatusNotice status="slow" /> : null}
      {fetchError ? <DataStatusNotice status="error" message={fetchError} onRetry={result ? nextRound : confirmPin} /> : null}

      {result ? (
        <section className="geo-receipt">
          <h2>{placeLabel(result.answerSido, result.answerName)}</h2>
          <p className="geo-fact">{result.fact}</p>
          <p className="geo-fact-meta">
            {t("geoShopShare", { n: result.shops[0]?.share ?? 0 })} · {t("geoReviewShare", { n: clues.reviewPercent })}
          </p>
          {clues.photo.imageUrl ? (
            // 관광공사 원본 주소는 도메인이 여러 개라 img로 바로 보여 준다.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="geo-receipt-photo" src={clues.photo.imageUrl} alt={clues.photo.typeLabel} />
          ) : (
            <p className="geo-meta">{t("geoPhotoEmpty")}</p>
          )}
          {result.shops.length ? (
            <ul className="geo-result-shops">
              {result.shops.map((shop) => (
                <li key={shop.genrankUrl + shop.name}>
                  {shop.name}{" "}
                  <a
                    className="geo-map-open"
                    href={naverMapHref(placeLabel(result.answerSido, result.answerName), shop.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("geoMapOpen")}
                  </a>{" "}
                  <GenrankOut href={shop.genrankUrl} label={shop.name} />
                </li>
              ))}
            </ul>
          ) : (
            <DataStatusNotice status="empty" message={t("geoNoShop")}>
              <button className="soft-btn" type="button" onClick={nextRound}>
                {t("geoNext")}
              </button>
            </DataStatusNotice>
          )}
          <p className="geo-edition">
            {result.editionLabel} · {t("geoReceiptSource")}{" "}
            <GenrankOut href={result.questionUrl} label={result.answerName} />{" "}
            <GenrankOut href={result.categoryUrl} label={t("geoTitle")} />
          </p>
          {scores.length < 5 ? (
            <button className="primary-btn geo-next" type="button" onClick={nextRound} disabled={busy}>
              {t("geoNextTown", { n: clues.round + 1 })}
            </button>
          ) : (
            <div className="geo-finish">
              <h2>{t("geoTotal", { score: total })}</h2>
              <p>{t(gradeKey(total))}</p>
              <p>
                {t("geoBest")} {best}
              </p>
            </div>
          )}
          <div className="geo-receipt-actions">
            <Link className="soft-btn" href="/marble">
              {t("geoGoMarble")}
            </Link>
            <button className="soft-btn" type="button" onClick={copyResult}>
              {t("geoCopyToday")}
            </button>
          </div>
          {copyNote ? <p className="geo-meta">{copyNote}</p> : null}
          {scores.length >= 5 ? (
            <button className="primary-btn geo-next" type="button" onClick={startPractice} disabled={busy}>
              {t("geoPractice")}
            </button>
          ) : null}
        </section>
      ) : null}

      {portalReady && photoModal.mounted
        ? createPortal(
            <div
              className={`overlay${photoModal.leaving ? " is-leaving" : ""}`}
              onClick={() => setPhotoOpen(false)}
            >
              <article
                className="prize-card modal-panel geo-photo-modal"
                role="dialog"
                aria-modal="true"
                aria-label={t("geoHintPhoto")}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="modal-head">
                  <button className="modal-x" type="button" aria-label={t("close")} onClick={() => setPhotoOpen(false)}>
                    X
                  </button>
                </div>
                <div className="modal-body">
                  {clues.photo.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="geo-photo is-sharp" src={clues.photo.imageUrl} alt={clues.photo.typeLabel} />
                  ) : (
                    <p>{t("geoPhotoEmpty")}</p>
                  )}
                  <p className="geo-meta">
                    {clues.photo.typeLabel} · 출처: 한국관광공사 <GenrankOut href={clues.questionUrl} label={t("geoHintPhoto")} />
                  </p>
                </div>
              </article>
            </div>,
            document.body,
          )
        : null}
    </main>
  );
}
