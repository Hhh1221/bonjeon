"use client";

import { useState } from "react";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { AUCTION_BIDS, AUCTION_ROUNDS, AUCTION_SEED, type AuctionBlind, type AuctionReveal } from "@/lib/auctionShared";

function wonLabel(value: number): string {
  const eok = Math.floor(Math.abs(value) / 100_000_000);
  const man = Math.round((Math.abs(value) % 100_000_000) / 10_000);
  const sign = value < 0 ? "-" : "";
  if (eok && man) return `${sign}${eok}억 ${man.toLocaleString("ko-KR")}만 원`;
  if (eok) return `${sign}${eok}억 원`;
  return `${sign}${man.toLocaleString("ko-KR")}만 원`;
}

export function AuctionGame({ initial }: { initial: AuctionBlind }) {
  const { t } = useLocale();
  const [lot, setLot] = useState(initial);
  const [cash, setCash] = useState(AUCTION_SEED);
  const [pick, setPick] = useState<number | "pass" | null>(null);
  const [reveal, setReveal] = useState<AuctionReveal | null>(null);
  const [used, setUsed] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [done, setDone] = useState(false);
  const slow = useSlowFlag(busy);

  async function hammer() {
    if (pick == null || busy || reveal) return;
    setBusy(true);
    setFetchError("");
    try {
      const bid = pick === "pass" ? 0 : pick;
      if (bid > cash) {
        setFetchError(t("auctionNoCash"));
        return;
      }
      const response = await fetch("/api/auction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: lot.token, bid }),
      });
      const data = (await response.json()) as { ok: boolean; data?: AuctionReveal; message?: string };
      if (!data.ok || !data.data) {
        setFetchError(data.message || t("auctionFail"));
        return;
      }
      setReveal(data.data);
      setUsed((list) => [...list, data.data!.brandId]);
      if (bid) setCash((value) => value - bid + data.data!.valueWon);
    } catch {
      setFetchError(t("auctionFail"));
    } finally {
      setBusy(false);
    }
  }

  async function nextRound() {
    if (lot.round >= AUCTION_ROUNDS) {
      setDone(true);
      return;
    }
    setBusy(true);
    setFetchError("");
    try {
      const params = new URLSearchParams({ round: String(lot.round + 1), used: used.join(",") });
      const response = await fetch(`/api/auction?${params.toString()}`);
      const data = (await response.json()) as { ok: boolean; data?: AuctionBlind; message?: string };
      if (!data.ok || !data.data) {
        setFetchError(data.message || t("auctionFail"));
        return;
      }
      setLot(data.data);
      setReveal(null);
      setPick(null);
    } catch {
      setFetchError(t("auctionFail"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bonjeon-page auction-page">
      <p className="local-kicker">{t("auctionKicker")}</p>
      <h1>{t("auctionTitle")}</h1>
      <p className="local-lead">{t("auctionLead")}</p>
      <p className="geo-edition">
        {lot.editionLabel} · 출처: GenRank.com <GenrankOut href={lot.categoryUrl} label={lot.categoryName} />
      </p>
      <p className="marble-cash">
        {t("auctionRound", { n: lot.round, total: AUCTION_ROUNDS })} · {t("marbleCash", { money: wonLabel(cash) })}
      </p>
      {slow ? <DataStatusNotice status="slow" /> : null}
      {fetchError ? <DataStatusNotice status="error" message={fetchError} onRetry={() => void hammer()} /> : null}

      {done ? (
        <article className="geo-card">
          <h2>{t("auctionDone")}</h2>
          <p>{t("marbleCash", { money: wonLabel(cash) })}</p>
          <button className="primary-btn" type="button" onClick={() => window.location.reload()}>
            {t("geoAgain")}
          </button>
        </article>
      ) : (
        <article className="geo-card auction-card">
          <p className="auction-blind">{reveal ? reveal.brandName : t("auctionHidden")}</p>
          <h2>
            {lot.categoryName} <GenrankOut href={lot.categoryUrl} label={lot.categoryName} />
          </h2>
          <p>
            {t("auctionClueRank", { rank: lot.rank, mention: lot.mentionLabel })}{" "}
            <GenrankOut href={lot.categoryUrl} label={lot.categoryName} />
          </p>
          <p>
            {t("auctionClueBlog", { pct: lot.blogPercent })} <GenrankOut href={lot.categoryUrl} label={lot.categoryName} />
          </p>
          {!reveal ? (
            <>
              <div className="auction-bids">
                {AUCTION_BIDS.map((bid) => (
                  <button
                    key={bid}
                    className={`soft-btn${pick === bid ? " on" : ""}`}
                    type="button"
                    onClick={() => setPick(bid)}
                  >
                    {wonLabel(bid)}
                  </button>
                ))}
                <button className={`soft-btn${pick === "pass" ? " on" : ""}`} type="button" onClick={() => setPick("pass")}>
                  {t("marblePass")}
                </button>
              </div>
              <button className="primary-btn" type="button" onClick={() => void hammer()} disabled={pick == null || busy}>
                {t("auctionHammer")}
              </button>
            </>
          ) : (
            <>
              <p>
                {reveal.brandName} · {t("auctionRevealCost", { cost: wonLabel(reveal.startupWon) })}{" "}
                <GenrankOut href={reveal.brandUrl} label={reveal.brandName} />
              </p>
              <p>
                {t("auctionRevealExit", {
                  rate: `${Math.round(reveal.exitRate * 1000) / 10}%`,
                  closed: reveal.closed,
                  moved: reveal.nameChanged,
                })}
              </p>
              <p>{reveal.paybackMonths == null ? t("marbleUnknown") : t("auctionPayback", { n: reveal.paybackMonths })}</p>
              <p>
                {t("auctionPnl", {
                  value: wonLabel(reveal.valueWon),
                  pnl: wonLabel(reveal.pnl),
                })}{" "}
                <GenrankOut href={reveal.categoryUrl} label={reveal.categoryName} />
              </p>
              <button className="primary-btn" type="button" onClick={() => void nextRound()}>
                {lot.round >= AUCTION_ROUNDS ? t("auctionSeeTotal") : t("geoNext")}
              </button>
            </>
          )}
          <p className="geo-edition">
            {lot.editionLabel} · 출처: GenRank.com{" "}
            <GenrankOut href={reveal ? reveal.brandUrl : lot.categoryUrl} label={reveal ? reveal.brandName : lot.categoryName} />
          </p>
        </article>
      )}
      <p>출처: GenRank.com</p>
    </main>
  );
}
