"use client";

import { useMemo, useState } from "react";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import type { MarbleBoard, MarbleTownCard } from "@/lib/marbleShared";
import { MARBLE_PASS_START, MARBLE_START_CASH } from "@/lib/marbleShared";

function wonLabel(value: number): string {
  const eok = Math.floor(value / 100_000_000);
  const man = Math.round((value % 100_000_000) / 10_000);
  if (eok && man) return `${eok}억 ${man.toLocaleString("ko-KR")}만 원`;
  if (eok) return `${eok}억 원`;
  return `${man.toLocaleString("ko-KR")}만 원`;
}

function tilePos(index: number): { gridRow: number; gridColumn: number } {
  if (index <= 4) return { gridRow: 1, gridColumn: index + 1 };
  if (index <= 7) return { gridRow: index - 3, gridColumn: 5 };
  if (index <= 12) return { gridRow: 5, gridColumn: 13 - index };
  return { gridRow: 17 - index, gridColumn: 1 };
}

export function MarbleGame({ board }: { board: MarbleBoard }) {
  const { t } = useLocale();
  const [cash, setCash] = useState(MARBLE_START_CASH);
  const [pos, setPos] = useState(0);
  const [dice, setDice] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [owned, setOwned] = useState<string[]>([]);
  const [card, setCard] = useState<MarbleTownCard | null>(board.startTown);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const slow = useSlowFlag(busy);
  const tile = board.tiles[pos];

  const towns = useMemo(() => board.towns, [board.towns]);

  async function loadTown(regionId: string) {
    const cached = towns[regionId];
    if (cached) {
      setCard(cached);
      return cached;
    }
    setBusy(true);
    setFetchError("");
    try {
      const response = await fetch(`/api/marble?regionId=${encodeURIComponent(regionId)}`);
      const data = (await response.json()) as { ok: boolean; data?: MarbleTownCard; message?: string };
      if (!data.ok || !data.data) {
        setFetchError(data.message || t("marbleFail"));
        return null;
      }
      setCard(data.data);
      return data.data;
    } catch {
      setFetchError(t("marbleFail"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function land(next: number, passedStart: boolean) {
    const nextTile = board.tiles[next];
    if (passedStart) setCash((value) => value + MARBLE_PASS_START);
    if (nextTile.kind === "start") {
      setNote(t("marbleStartNote"));
      return;
    }
    if (nextTile.kind === "key") {
      const bonus = Math.random() > 0.45;
      const amount = bonus ? 15_000_000 : 12_000_000;
      setCash((value) => (bonus ? value + amount : Math.max(0, value - amount)));
      setNote(bonus ? t("marbleKeyPlus") : t("marbleKeyMinus"));
      return;
    }
    if (!nextTile.regionId) return;
    const town = towns[nextTile.regionId] || (await loadTown(nextTile.regionId));
    if (!town) return;
    setCard(town);
    if (owned.includes(town.regionId)) {
      setCash((value) => value + town.toll);
      setNote(t("marbleTollGot", { place: town.place, money: wonLabel(town.toll) }));
    } else {
      setNote(t("marbleLandAsk", { place: town.place }));
    }
    if (town.crisis) {
      setCash((value) => Math.max(0, value - 8_000_000));
      setNote(t("marbleCrisis", { place: town.place }));
    }
  }

  function roll() {
    if (rolling || busy) return;
    setRolling(true);
    setFetchError("");
    let ticks = 0;
    const timer = window.setInterval(() => {
      setDice(1 + Math.floor(Math.random() * 6));
      ticks += 1;
      if (ticks < 8) return;
      window.clearInterval(timer);
      const value = 1 + Math.floor(Math.random() * 6);
      setDice(value);
      const next = (pos + value) % board.tiles.length;
      const passedStart = pos + value >= board.tiles.length;
      setPos(next);
      setRolling(false);
      void land(next, passedStart);
    }, 70);
  }

  function buy() {
    if (!card || tile.kind !== "town" || owned.includes(card.regionId)) return;
    if (cash < card.buyPrice) {
      setNote(t("marbleNoCash"));
      return;
    }
    setCash((value) => value - card.buyPrice);
    setOwned((list) => [...list, card.regionId]);
    setNote(t("marbleBought", { place: card.place }));
  }

  function pass() {
    setNote(t("marblePassed"));
  }

  return (
    <main className="bonjeon-page marble-page">
      <p className="local-kicker">{t("marbleKicker")}</p>
      <h1>{t("marbleTitle")}</h1>
      <p className="local-lead">{t("marbleLead")}</p>
      <p className="geo-edition">
        {board.editionLabel} · 출처: GenRank.com <GenrankOut href={board.categoryUrl} label={t("marbleTitle")} />
      </p>
      <p className="marble-cash">
        {t("marbleCash", { money: wonLabel(cash) })} · {t("marbleOwned", { n: owned.length })}
      </p>
      {slow ? <DataStatusNotice status="slow" /> : null}
      {fetchError ? <DataStatusNotice status="error" message={fetchError} onRetry={() => tile.regionId && void loadTown(tile.regionId)} /> : null}

      <section className="marble-board" aria-label={t("marbleBoardAria")}>
        {board.tiles.map((item) => {
          const style = tilePos(item.index);
          const here = item.index === pos;
          return (
            <div
              key={item.index}
              className={`marble-tile${here ? " is-here" : ""}${item.kind === "key" ? " is-key" : ""}${item.regionId && owned.includes(item.regionId) ? " is-owned" : ""}`}
              style={style}
            >
              {item.label}
            </div>
          );
        })}
        <div className="marble-center">
          <p className="marble-dice" aria-live="polite">
            {dice}
          </p>
          <button className="primary-btn" type="button" onClick={roll} disabled={rolling || busy}>
            {t("marbleRoll")}
          </button>
          <p className="marble-here">{t("marbleHere", { name: tile.label })}</p>
        </div>
      </section>

      {card ? (
        <article className="geo-card marble-card">
          <h2>
            {card.place} <GenrankOut href={card.questionUrl} label={card.place} />
          </h2>
          {card.empty ? (
            <DataStatusNotice status="empty">
              <button className="soft-btn" type="button" onClick={roll}>
                {t("marbleRoll")}
              </button>
            </DataStatusNotice>
          ) : (
            <>
              <p>
                {t("marbleShop", { name: card.shopName, share: card.shopShare, review: card.reviewPercent })}{" "}
                <GenrankOut href={card.shopUrl} label={card.shopName} />
              </p>
              <p>
                {card.avgEok == null ? t("marbleNoApt") : t("marbleApt", { price: card.avgEok, n: card.tradeCount })}{" "}
                <GenrankOut href={card.questionUrl} label={card.place} />
              </p>
              <p>
                {card.brandName
                  ? t("marbleFtc", {
                      name: card.brandName,
                      cost: card.startupWon == null ? t("marbleUnknown") : wonLabel(card.startupWon),
                      rate: card.exitRate == null ? t("marbleUnknown") : `${Math.round(card.exitRate * 1000) / 10}%`,
                    })
                  : t("marbleNoFtc")}{" "}
                {card.brandName ? <GenrankOut href={card.categoryUrl} label={card.brandName} /> : null}
              </p>
              <p className="marble-fact">{card.fact}</p>
              {tile.kind === "town" && tile.regionId === card.regionId && !owned.includes(card.regionId) ? (
                <div className="next-actions">
                  <button className="primary-btn" type="button" onClick={buy}>
                    {t("marbleBuy")}
                  </button>
                  <button className="soft-btn" type="button" onClick={pass}>
                    {t("marblePass")}
                  </button>
                </div>
              ) : null}
            </>
          )}
          <p className="geo-edition">
            {card.editionLabel} · 출처: GenRank.com <GenrankOut href={card.questionUrl} label={card.place} />
          </p>
        </article>
      ) : (
        <DataStatusNotice status="empty">
          <button className="soft-btn" type="button" onClick={roll}>
            {t("marbleRoll")}
          </button>
        </DataStatusNotice>
      )}
      {note ? <p className="geo-note">{note}</p> : null}
      <p>출처: GenRank.com</p>
    </main>
  );
}
