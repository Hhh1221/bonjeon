"use client";

import { useMemo, useState } from "react";
import { copyText } from "@/components/CopyQuestionsButton";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import type { GeoGuessResult, GeoRoundClues } from "@/lib/geoguessr";
import type { GeoPin, GeoZone } from "@/lib/regionGeo";

const FILTERS: Array<{ id: "all" | GeoZone; label: "geoFilterAll" | "geoFilterCapital" | "geoFilterYeongnam" | "geoFilterHonam" | "geoFilterRest" }> = [
  { id: "all", label: "geoFilterAll" },
  { id: "capital", label: "geoFilterCapital" },
  { id: "yeongnam", label: "geoFilterYeongnam" },
  { id: "honam", label: "geoFilterHonam" },
  { id: "rest", label: "geoFilterRest" },
];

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

export function GeoGuessrGame({ initial, pins }: { initial: GeoRoundClues; pins: GeoPin[] }) {
  const { t } = useLocale();
  const [clues, setClues] = useState(initial);
  const [filter, setFilter] = useState<"all" | GeoZone>("all");
  const [picked, setPicked] = useState("");
  const [sharp, setSharp] = useState(false);
  const [result, setResult] = useState<GeoGuessResult | null>(null);
  const [used, setUsed] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [note, setNote] = useState(initial.note);
  const [copyNote, setCopyNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const slow = useSlowFlag(busy);

  const visible = useMemo(() => pins.filter((pin) => filter === "all" || pin.zone === filter), [filter, pins]);
  const finished = scores.length >= 5 && Boolean(result);
  const total = scores.reduce((sum, value) => sum + value, 0);

  async function confirmPin() {
    if (!picked || result || busy) {
      if (!picked) setNote(t("geoNeedPin"));
      return;
    }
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
      setResult(data.data);
      setUsed((prev) => [...prev, data.data!.answerId]);
      setScores((prev) => [...prev, data.data!.score]);
      setNote("");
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
      const params = new URLSearchParams({
        round: String(clues.round + 1),
        used: used.join(","),
        seed: `${Date.now()}-${clues.round + 1}`,
      });
      const response = await fetch(`/api/geoguessr?${params.toString()}`);
      const data = (await response.json()) as { ok: boolean; data?: GeoRoundClues };
      if (!data.ok || !data.data) {
        setFetchError(t("geoGuessFail"));
        return;
      }
      setClues(data.data);
      setPicked("");
      setSharp(false);
      setResult(null);
      setNote(data.data.note);
      setCopyNote("");
    } catch {
      setFetchError(t("geoGuessFail"));
    } finally {
      setBusy(false);
    }
  }

  async function copyResult() {
    const text = `${t("geoCopyTitle")}\n${t("geoTotal", { score: total })}\n${t(gradeKey(total))}\n출처: GenRank.com`;
    const ok = await copyText(text);
    setCopyNote(ok ? t("geoCopyDone") : t("geoCopyFail"));
  }

  function restart() {
    window.location.reload();
  }

  return (
    <main className="bonjeon-page geo-page">
      <p className="local-kicker">{t("geoKicker")}</p>
      <h1>{t("geoTitle")}</h1>
      <p className="local-lead">{t("geoLead")}</p>
      <p className="geo-edition">
        {clues.editionLabel} · 출처: GenRank.com <GenrankOut href={clues.genrankHref} label={t("geoTitle")} />{" "}
        <GenrankOut href={clues.questionUrl} label={t("geoClueShops")} />
      </p>

      <section className="geo-round" aria-live="polite">
        <p className="geo-round-label">{t("geoRound", { n: clues.round })}</p>
        <div className="geo-clues">
          <article className="geo-card">
            <h2>{t("geoClueShops")}</h2>
            {clues.shops.length ? (
              <ol>
                {clues.shops.map((shop) => (
                  <li key={shop.genrankUrl + shop.name}>
                    <strong>{shop.name}</strong>
                    <span>
                      {t("geoShopShare", { n: shop.share })} <GenrankOut href={shop.genrankUrl} label={shop.name} />
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <DataStatusNotice status="empty" message={t("geoNoShop")}>
                <button className="soft-btn" type="button" onClick={restart}>
                  {t("geoAgain")}
                </button>
              </DataStatusNotice>
            )}
            <p className="geo-meta">
              {t("geoReviewShare", { n: clues.reviewPercent })}{" "}
              <GenrankOut href={clues.questionUrl} label={t("geoClueShops")} />{" "}
              <GenrankOut href={clues.genrankHref} label={t("geoTitle")} />
            </p>
          </article>
          <article className="geo-card">
            <h2>{t("geoClueWeather")}</h2>
            {clues.weather.tempC == null ? (
              <p>{t("geoWeatherEmpty")}</p>
            ) : (
              <p className="geo-big">
                {t("geoWeatherLine", {
                  temp: clues.weather.tempC,
                  label: clues.weather.label,
                  humidity: clues.weather.humidity ?? "-",
                })}
              </p>
            )}
            <p className="geo-meta">
              <GenrankOut href={clues.questionUrl} label={t("geoClueWeather")} />
            </p>
          </article>
          <article className="geo-card">
            <h2>{t("geoCluePrice")}</h2>
            {clues.apt.avgEok == null ? (
              <p>{t("geoPriceEmpty")}</p>
            ) : (
              <p className="geo-big">{t("geoPriceLine", { price: clues.apt.avgEok, n: clues.apt.tradeCount })}</p>
            )}
            <p className="geo-meta">
              <GenrankOut href={clues.questionUrl} label={t("geoCluePrice")} />
            </p>
          </article>
          <article className="geo-card geo-photo-card">
            <h2>{t("geoCluePhoto")}</h2>
            {clues.photo.imageUrl ? (
              // 관광공사 원본 주소는 도메인이 여러 개라 img로 바로 보여 준다.
              // eslint-disable-next-line @next/next/no-img-element
              <img className={sharp ? "geo-photo is-sharp" : "geo-photo"} src={clues.photo.imageUrl} alt={clues.photo.typeLabel} />
            ) : (
              <p>{t("geoPhotoEmpty")}</p>
            )}
            <p className="geo-meta">
              {clues.photo.typeLabel} <GenrankOut href={clues.questionUrl} label={t("geoCluePhoto")} />
            </p>
            {clues.photo.imageUrl && !sharp ? (
              <button className="soft-btn" type="button" onClick={() => setSharp(true)}>
                {t("geoPhotoOpen")}
              </button>
            ) : null}
          </article>
        </div>
      </section>

      <section className="geo-map-wrap">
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
        <svg className="geo-map" viewBox="0 0 300 380" role="img" aria-label={t("geoMapAria")}>
          <path
            className="geo-land"
            d="M78 78c18-22 48-28 78-18 22 8 40 6 62 18 28 16 42 40 38 68-2 22 16 40 18 64 2 28-10 52-8 78 8 16 4 36-12 46-18 12-28 8-46 20-16 10-28 8-48 16-22 8-48 2-62-16-12-16-8-34-22-48-16-16-28-28-24-50 4-20 18-30 16-50-6-20 2-40 18-52 12-10 10-28 12-46 2-16 0-24-10-30z"
          />
          <ellipse className="geo-land" cx="76" cy="326" rx="30" ry="18" />
          {visible.map((pin) => {
            const point = pinPoint(pin.lat, pin.lng);
            const on = picked === pin.regionId;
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
                    setNote("");
                  }}
                />
                <circle className={on ? "geo-pin on" : "geo-pin"} cx={point.x} cy={point.y} r={on ? 8 : 6}>
                  <title>{placeLabel(pin.sido, pin.nameKo)}</title>
                </circle>
              </g>
            );
          })}
        </svg>
        <div className="geo-pin-list">
          {visible.map((pin) => (
            <button
              key={pin.regionId}
              className={picked === pin.regionId ? "chip on" : "chip"}
              type="button"
              onClick={() => {
                if (result) return;
                setPicked(pin.regionId);
                setNote("");
              }}
            >
              {placeLabel(pin.sido, pin.nameKo)}
            </button>
          ))}
        </div>
        <p className="geo-pick-name">
          {picked
            ? placeLabel(pins.find((pin) => pin.regionId === picked)?.sido || "", pins.find((pin) => pin.regionId === picked)?.nameKo || "")
            : t("geoNeedPin")}
        </p>
        {!result ? (
          <button className="primary-btn geo-confirm" type="button" onClick={confirmPin} disabled={busy}>
            {t("geoPick")}
          </button>
        ) : null}
      </section>

      {slow ? <DataStatusNotice status="slow" /> : null}
      {fetchError ? <DataStatusNotice status="error" message={fetchError} onRetry={result ? nextRound : confirmPin} /> : null}
      {note && clues.shops.length ? <p className="geo-note">{note}</p> : null}

      {result ? (
        <section className="geo-result">
          <h2>
            {placeLabel(result.answerSido, result.answerName)}
          </h2>
          <p>{t("geoDistance", { km: result.km })}</p>
          <p className="geo-big">{t("geoScore", { score: result.score })}</p>
          <p>{result.fact}</p>
          {result.shops.length ? (
            <ul className="geo-result-shops">
              {result.shops.map((shop) => (
                <li key={shop.genrankUrl + shop.name}>
                  {shop.name} <GenrankOut href={shop.genrankUrl} label={shop.name} />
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
            {result.editionLabel} · 출처: GenRank.com · 기상청 · 국토교통부 · 한국관광공사{" "}
            <GenrankOut href={result.questionUrl} label={result.answerName} />{" "}
            <GenrankOut href={result.categoryUrl} label={t("geoTitle")} />
          </p>
          {scores.length < 5 ? (
            <button className="primary-btn" type="button" onClick={nextRound} disabled={busy}>
              {t("geoNext")}
            </button>
          ) : null}
        </section>
      ) : null}

      {finished ? (
        <section className="geo-finish">
          <h2>{t("geoTotal", { score: total })}</h2>
          <p>{t(gradeKey(total))}</p>
          <button className="primary-btn" type="button" onClick={copyResult}>
            {t("geoCopy")}
          </button>
          {copyNote ? <p>{copyNote}</p> : null}
          <button className="soft-btn" type="button" onClick={restart}>
            {t("geoAgain")}
          </button>
        </section>
      ) : null}
    </main>
  );
}
