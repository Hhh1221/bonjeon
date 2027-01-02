"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { copyText } from "@/components/CopyQuestionsButton";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { KoreaGeoMap } from "@/components/KoreaGeoMap";
import { useLocale } from "@/components/LocaleProvider";
import { TourPhotoCredit } from "@/components/TourPhotoCredit";
import type { GeoGuessResult, GeoRoundClues } from "@/lib/geoguessr";
import { pinPoint } from "@/lib/koreaMap";
import type { GeoPin } from "@/lib/regionGeo";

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

function gradeKey(total: number): "geoGradeHigh" | "geoGradeMid" | "geoGradeLow" | "geoGradeStart" {
  if (total >= 90) return "geoGradeHigh";
  if (total >= 70) return "geoGradeMid";
  if (total >= 50) return "geoGradeLow";
  return "geoGradeStart";
}

function placeLabel(sido: string, nameKo: string) {
  return sido === nameKo ? nameKo : `${sido} ${nameKo}`;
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

function labelAnchor(x: number, y: number) {
  if (y > 300) return { x: x + 10, y: y - 12, anchor: "start" as const };
  if (x > 230) return { x: x - 12, y: y - 12, anchor: "end" as const };
  if (x < 90) return { x: x + 12, y: y - 12, anchor: "start" as const };
  return { x, y: y - 14, anchor: "middle" as const };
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
  const [picked, setPicked] = useState("");
  const [result, setResult] = useState<GeoGuessResult | null>(null);
  const [roundScore, setRoundScore] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [logs, setLogs] = useState<RoundLog[]>([]);
  const [copyNote, setCopyNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const slow = useSlowFlag(busy);

  const total = scores.reduce((sum, value) => sum + value, 0);
  const finished = Boolean(result && scores.length >= 5);
  const nearCount = logs.filter((row) => row.km <= NEAR_KM).length;
  const avgKm = logs.length ? Math.round((logs.reduce((sum, row) => sum + row.km, 0) / logs.length) * 10) / 10 : 0;
  const avgReview = logs.length ? Math.round(logs.reduce((sum, row) => sum + row.reviewPercent, 0) / logs.length) : 0;
  const pick = [...logs].sort((a, b) => a.km - b.km || b.score - a.score)[0];
  const candidates = clues.candidates?.length ? clues.candidates : pins.slice(0, 4);
  const pickedChoice = candidates.find((row) => row.regionId === picked);
  const answerPoint = result ? pinPoint(result.lat, result.lng) : null;
  const guessPin = candidates.find((row) => row.regionId === picked) || pins.find((row) => row.regionId === picked);
  const guessPoint = guessPin ? pinPoint(guessPin.lat, guessPin.lng) : null;

  useEffect(() => {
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
      const scored = data.data.score;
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
      setCopyNote("");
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
      setCopyNote("");
    } catch {
      setFetchError(t("geoGuessFail"));
    } finally {
      setBusy(false);
    }
  }

  const weatherWord = clues.weather.label === "강수 없음" ? "맑음" : clues.weather.label;
  const weatherBadge =
    clues.weather.tempC == null ? t("geoWeatherEmpty") : t("geoWeatherBadge", { temp: clues.weather.tempC, label: weatherWord });
  const priceBadge = clues.apt.avgEok == null ? t("geoPriceEmpty") : t("geoPriceBadge", { price: clues.apt.avgEok });
  const confirmLabel = pickedChoice ? t("geoPickPlace", { place: pickedChoice.shortName }) : t("geoNeedPin");

  return (
    <main className={result ? "bonjeon-page geo-page is-result" : "bonjeon-page geo-page is-play"}>
      <h1 className="sr-only">{t("geoTitle")}</h1>

      {!result ? (
        <section className="geo-play-head" aria-live="polite">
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
              {t("geoMyScore")} {total}
            </span>
          </p>
          <p className="geo-edition">
            {clues.editionLabel} · 출처: GenRank.com <GenrankOut href={clues.genrankHref} label={t("geoTitle")} />
          </p>
          <p className="geo-question">{t("geoQuestion")}</p>

          <figure className="geo-photo-card">
            {clues.photo.imageUrl ? (
              // 관광공사 원본 주소는 도메인이 여러 개라 img로 바로 보여 준다.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="geo-hero-photo"
                src={tourPhotoSrc(clues.photo.imageUrl)}
                alt={clues.photo.typeLabel || t("geoCluePhoto")}
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="geo-hero-empty">{t("geoPhotoEmpty")}</div>
            )}
            {clues.photo.imageUrl ? <figcaption className="geo-photo-credit">{t("geoTourCredit")}</figcaption> : null}
          </figure>

          {clues.trait ? <p className="geo-trait">{clues.trait}</p> : null}

          <div className="geo-fact-badges">
            <span className="geo-fact-badge">{weatherBadge}</span>
            <span className="geo-fact-badge">{priceBadge}</span>
          </div>

          {clues.shops.length ? (
            <ul className="geo-shop-chips">
              {clues.shops.map((shop, index) => (
                <li key={shop.genrankUrl + shop.name}>
                  <span className="geo-shop-chip">
                    {index + 1} {shop.name}
                  </span>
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
          <div className="geo-map-stage">
            <KoreaGeoMap ariaLabel={t("geoMapAria")}>
              {result && answerPoint && guessPoint ? (
                <line className="geo-gap-line" x1={guessPoint.x} y1={guessPoint.y} x2={answerPoint.x} y2={answerPoint.y} />
              ) : null}
              {candidates.map((pin) => {
                const point = pinPoint(pin.lat, pin.lng);
                const label = labelAnchor(point.x, point.y);
                const on = picked === pin.regionId;
                const isAnswer = result?.answerId === pin.regionId;
                const isGuess = Boolean(result) && picked === pin.regionId;
                const pinClass = isAnswer ? "geo-pin answer" : isGuess ? "geo-pin miss" : on ? "geo-pin on" : "geo-pin";
                return (
                  <g key={pin.regionId}>
                    <circle
                      className="geo-pin-hit"
                      cx={point.x}
                      cy={point.y}
                      r="18"
                      onClick={() => {
                        if (result) return;
                        setPicked(pin.regionId);
                      }}
                    />
                    <circle className={pinClass} cx={point.x} cy={point.y} r={on || isAnswer || isGuess ? 9 : 8} />
                    <text className={on ? "geo-pin-label on" : "geo-pin-label"} x={label.x} y={label.y} textAnchor={label.anchor}>
                      {pin.shortName}
                    </text>
                  </g>
                );
              })}
            </KoreaGeoMap>
            {result ? (
              <p className="geo-badge">
                {result.km === 0 ? t("geoCorrectBadge", { score: roundScore }) : t("geoRoundBadge", { km: result.km, score: roundScore })}
              </p>
            ) : null}
          </div>

          {!result ? (
            <div className="geo-choice-grid">
              {candidates.map((pin) => (
                <button
                  key={pin.regionId}
                  className={picked === pin.regionId ? "geo-choice on" : "geo-choice"}
                  type="button"
                  onClick={() => setPicked(pin.regionId)}
                >
                  {pin.shortName}
                </button>
              ))}
            </div>
          ) : null}

          {!result ? (
            <button className="primary-btn geo-confirm" type="button" onClick={confirmPin} disabled={!picked || busy}>
              {confirmLabel}
            </button>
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
    </main>
  );
}
