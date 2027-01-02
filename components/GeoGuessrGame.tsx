"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { copyText } from "@/components/CopyQuestionsButton";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { TourPhotoCredit } from "@/components/TourPhotoCredit";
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

const HINT_MAX = 3;
const HINT_COST = 1;
const DIST_MAX = 17;
const NEAR_KM = 30;
const BEST_KEY = "rankvillage:geo-best:v2";

type RoundLog = {
  round: number;
  answerId: string;
  answerName: string;
  answerSido: string;
  km: number;
  score: number;
  avgEok: number | null;
  tempC: number | null;
  topShop: string;
  topShopUrl: string;
  photoUrl: string | null;
  photoType: string;
  reviewPercent: number;
  questionUrl: string;
};

function pinPoint(lat: number, lng: number) {
  const x = ((lng - 125.7) / (129.8 - 125.7)) * 248 + 26;
  const y = ((38.85 - lat) / (38.85 - 33.05)) * 330 + 22;
  return { x, y };
}

function gradeKey(total: number): "geoGradeHigh" | "geoGradeMid" | "geoGradeLow" | "geoGradeStart" {
  if (total >= 90) return "geoGradeHigh";
  if (total >= 70) return "geoGradeMid";
  if (total >= 50) return "geoGradeLow";
  return "geoGradeStart";
}

function distanceScore(km: number) {
  return Math.max(0, Math.min(DIST_MAX, Math.round(DIST_MAX * Math.exp(-km / 180))));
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

function tourPhotoSrc(url: string | null | undefined) {
  if (!url) return "";
  const https = url.startsWith("http://") ? `https://${url.slice("http://".length)}` : url;
  return `/api/tour-photo?url=${encodeURIComponent(https)}`;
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
  const [logs, setLogs] = useState<RoundLog[]>([]);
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
  const finished = Boolean(result && scores.length >= 5);
  const nearCount = logs.filter((row) => row.km <= NEAR_KM).length;
  const avgKm = logs.length ? Math.round((logs.reduce((sum, row) => sum + row.km, 0) / logs.length) * 10) / 10 : 0;
  const avgReview = logs.length ? Math.round(logs.reduce((sum, row) => sum + row.reviewPercent, 0) / logs.length) : 0;
  const pick = [...logs].sort((a, b) => a.km - b.km || b.score - a.score)[0];
  const guessPin = pins.find((pin) => pin.regionId === picked);
  const answerPoint = result ? pinPoint(result.lat, result.lng) : null;
  const guessPoint = guessPin ? pinPoint(guessPin.lat, guessPin.lng) : null;

  useEffect(() => {
    setPortalReady(true);
    const saved = Number(window.localStorage.getItem(BEST_KEY) || "0");
    if (Number.isFinite(saved) && saved > 0 && saved <= 100) setBest(saved);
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
      const scored = distanceScore(data.data.km) + hintBonusOf(openedHints);
      setResult(data.data);
      setRoundScore(scored);
      setUsed((prev) => [...prev, data.data!.answerId]);
      setScores((prev) => [...prev, scored]);
      setLogs((prev) => [
        ...prev,
        {
          round: clues.round,
          answerId: data.data!.answerId,
          answerName: data.data!.answerName,
          answerSido: data.data!.answerSido,
          km: data.data!.km,
          score: scored,
          avgEok: clues.apt.avgEok,
          tempC: clues.weather.tempC,
          topShop: data.data!.shops[0]?.name || "",
          topShopUrl: data.data!.shops[0]?.genrankUrl || data.data!.questionUrl,
          photoUrl: clues.photo.imageUrl,
          photoType: clues.photo.typeLabel,
          reviewPercent: clues.reviewPercent,
          questionUrl: data.data!.questionUrl,
        },
      ]);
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
    const text = `${t("geoCopyTitle")}\n${t("geoDailyChallenge", monthDay(dailySeed))}\n${t("geoTotal", { score: total })}\n${t("geoFinishNear", { n: nearCount, km: avgKm })}\n${t(gradeKey(total))}\n출처: GenRank.com`;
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
      setLogs([]);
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

      {!finished ? (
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
              d="M120.0 40.0 C130.7 35.7 153.3 34.7 168.0 36.0 C182.7 37.3 198.0 42.7 208.0 48.0 C218.0 53.3 225.0 60.7 228.0 68.0 C231.0 75.3 224.0 83.7 226.0 92.0 C228.0 100.3 235.7 108.3 240.0 118.0 C244.3 127.7 249.0 140.0 252.0 150.0 C255.0 160.0 257.3 168.3 258.0 178.0 C258.7 187.7 258.0 198.7 256.0 208.0 C254.0 217.3 250.3 227.0 246.0 234.0 C241.7 241.0 237.7 246.7 230.0 250.0 C222.3 253.3 210.3 252.0 200.0 254.0 C189.7 256.0 178.3 260.0 168.0 262.0 C157.7 264.0 148.0 266.0 138.0 266.0 C128.0 266.0 118.0 263.3 108.0 262.0 C98.0 260.7 86.3 260.0 78.0 258.0 C69.7 256.0 60.7 255.3 58.0 250.0 C55.3 244.7 60.0 234.7 62.0 226.0 C64.0 217.3 68.0 207.7 70.0 198.0 C72.0 188.3 72.7 178.0 74.0 168.0 C75.3 158.0 78.3 147.3 78.0 138.0 C77.7 128.7 72.3 119.0 72.0 112.0 C71.7 105.0 73.3 101.0 76.0 96.0 C78.7 91.0 83.3 87.7 88.0 82.0 C92.7 76.3 98.7 69.0 104.0 62.0 C109.3 55.0 109.3 44.3 120.0 40.0 Z"
            />
            <path
              className="geo-land"
              d="M48 326c10-14 30-18 50-14 16 4 24 14 20 26-4 12-20 20-42 20-20 0-34-8-38-20-2-8 4-12 10-12z"
            />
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
          {result ? <p className="geo-badge">{t("geoRoundBadge", { km: result.km, score: roundScore })}</p> : null}
        </div>
        {!result ? (
          <button className="primary-btn geo-confirm" type="button" onClick={confirmPin} disabled={!picked || busy}>
            {t("geoPick")}
          </button>
        ) : null}
      </section>
      ) : null}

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

      {result && !finished ? (
        <section className="geo-receipt">
          <h2>{placeLabel(result.answerSido, result.answerName)}</h2>
          <p className="geo-fact">{result.fact}</p>
          <p className="geo-fact-meta">
            {t("geoShopShare", { n: result.shops[0]?.share ?? 0 })} · {t("geoReviewShare", { n: clues.reviewPercent })}
          </p>
          {clues.photo.imageUrl ? (
            // 관광공사 원본 주소는 도메인이 여러 개라 img로 바로 보여 준다.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="geo-receipt-photo" src={tourPhotoSrc(clues.photo.imageUrl)} alt={clues.photo.typeLabel} referrerPolicy="no-referrer" />
          ) : (
            <p className="geo-meta">{t("geoPhotoEmpty")}</p>
          )}
          {clues.photo.imageUrl ? <TourPhotoCredit /> : null}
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
            {result.editionLabel} · {t("geoReceiptSource")} <GenrankOut href={result.questionUrl} label={result.answerName} />
          </p>
          <button className="primary-btn geo-next" type="button" onClick={nextRound} disabled={busy}>
            {t("geoNextTown", { n: clues.round + 1 })}
          </button>
        </section>
      ) : null}

      {finished && pick ? (
        <section className="geo-finish">
          <div className="geo-finish-banner">
            <p className="geo-finish-score">{t("geoTotal", { score: total })}</p>
            <p className="geo-finish-near">{t("geoFinishNear", { n: nearCount, km: avgKm })}</p>
            <p className="geo-finish-badge">{t(gradeKey(total))}</p>
            <p className="geo-meta">
              {t("geoBest")} {best}
            </p>
          </div>
          <h2>{t("geoSummaryTitle")}</h2>
          <ol className="geo-summary">
            {logs.map((row) => (
              <li key={`${row.round}-${row.answerId}`}>
                <strong>
                  {t("geoSummaryRound", { n: row.round })} · {placeLabel(row.answerSido, row.answerName)}
                </strong>
                <span>
                  {t("geoSummaryKm", { km: row.km })} ·{" "}
                  {row.avgEok == null ? t("geoNoRecord") : t("geoSummaryPrice", { price: row.avgEok })} ·{" "}
                  {row.tempC == null ? t("geoNoRecord") : t("geoSummaryTemp", { temp: row.tempC })}
                </span>
                <span>
                  {row.topShop || t("geoNoShop")} {row.topShop ? <GenrankOut href={row.topShopUrl} label={row.topShop} /> : null}
                </span>
              </li>
            ))}
          </ol>
          <article className="geo-pick-card">
            <h2>{t("geoPickTitle")}</h2>
            <p className="geo-pick-name">{placeLabel(pick.answerSido, pick.answerName)}</p>
            {pick.photoUrl ? (
              // 관광공사 원본 주소는 도메인이 여러 개라 img로 바로 보여 준다.
              // eslint-disable-next-line @next/next/no-img-element
              <img className="geo-receipt-photo" src={tourPhotoSrc(pick.photoUrl)} alt={pick.photoType} referrerPolicy="no-referrer" />
            ) : (
              <p className="geo-meta">{t("geoPhotoEmpty")}</p>
            )}
            {pick.photoUrl ? <TourPhotoCredit /> : null}
            <p className="geo-fact">
              {pick.tempC == null ? t("geoNoRecord") : t("geoSummaryTemp", { temp: pick.tempC })}
              {pick.topShop ? ` · ${pick.topShop}` : ""}
            </p>
            <div className="geo-pick-links">
              {pick.topShop ? (
                <a
                  className="geo-map-open"
                  href={naverMapHref(placeLabel(pick.answerSido, pick.answerName), pick.topShop)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("geoNaverMap")}
                </a>
              ) : null}
              <GenrankOut href={pick.questionUrl} label={pick.answerName} />
            </div>
          </article>
          <p className="geo-discover">{t("geoDiscover", { n: avgReview })}</p>
          <div className="geo-finish-actions">
            <button className="soft-btn" type="button" onClick={copyResult}>
              {t("geoCopyToday")}
            </button>
            <Link className="soft-btn" href="/marble">
              {t("geoGoMarble")}
            </Link>
            <button className="primary-btn" type="button" onClick={startPractice} disabled={busy}>
              {t("geoPractice")}
            </button>
          </div>
          {copyNote ? <p className="geo-meta">{copyNote}</p> : null}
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
                    <img className="geo-photo is-sharp" src={tourPhotoSrc(clues.photo.imageUrl)} alt={clues.photo.typeLabel} referrerPolicy="no-referrer" />
                  ) : (
                    <p>{t("geoPhotoEmpty")}</p>
                  )}
                  {clues.photo.imageUrl ? <TourPhotoCredit /> : null}
                  <p className="geo-meta">
                    {clues.photo.typeLabel} <GenrankOut href={clues.questionUrl} label={t("geoHintPhoto")} />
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
