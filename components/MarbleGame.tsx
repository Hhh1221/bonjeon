"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import type { MarbleBoard, MarbleTownCard } from "@/lib/marbleShared";
import { MARBLE_PASS_START, MARBLE_START_CASH } from "@/lib/marbleShared";

const MAX_TURNS = 10;
const GANGNAM_INDEX = 1;
const KEY_BONUS = 25_000_000;
const KEY_CHECK = 25_000_000;
const KEY_RENT = 20_000_000;

type Owner = "me" | "ai";
type Phase = "roll" | "decide" | "key" | "ai" | "over";
type KeyId = "surge" | "inspect" | "price" | "warp" | "rent" | "exempt";

const KEYS: KeyId[] = ["surge", "inspect", "price", "warp", "rent", "exempt"];

interface Side {
  cash: number;
  pos: number;
  owned: string[];
  exempt: boolean;
}

interface GameState {
  me: Side;
  ai: Side;
  doubled: Record<string, boolean>;
  turn: number;
  phase: Phase;
  towns: Record<string, MarbleTownCard>;
}

function wonLabel(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const eok = Math.floor(abs / 100_000_000);
  const man = Math.round((abs % 100_000_000) / 10_000);
  if (eok && man) return `${sign}${eok}억 ${man.toLocaleString("ko-KR")}만 원`;
  if (eok) return `${sign}${eok}억 원`;
  return `${sign}${man.toLocaleString("ko-KR")}만 원`;
}

function tilePos(index: number): { gridRow: number; gridColumn: number } {
  if (index <= 4) return { gridRow: 1, gridColumn: index + 1 };
  if (index <= 7) return { gridRow: index - 3, gridColumn: 5 };
  if (index <= 12) return { gridRow: 5, gridColumn: 13 - index };
  return { gridRow: 17 - index, gridColumn: 1 };
}

function freshSide(): Side {
  return { cash: MARBLE_START_CASH, pos: 0, owned: [], exempt: false };
}

function ownerOf(game: GameState, regionId: string): Owner | null {
  if (game.me.owned.includes(regionId)) return "me";
  if (game.ai.owned.includes(regionId)) return "ai";
  return null;
}

function townValue(game: GameState, ids: string[]): number {
  return ids.reduce((sum, id) => sum + (game.towns[id]?.buyPrice || 0), 0);
}

function assets(game: GameState, side: Side): number {
  return side.cash + townValue(game, side.owned);
}

function tollOf(game: GameState, town: MarbleTownCard): number {
  return game.doubled[town.regionId] ? town.toll * 2 : town.toll;
}

export function MarbleGame({ board }: { board: MarbleBoard }) {
  const { t } = useLocale();
  const [game, setGame] = useState<GameState>({
    me: freshSide(),
    ai: freshSide(),
    doubled: {},
    turn: 1,
    phase: "roll",
    towns: board.towns,
  });
  const gameRef = useRef(game);
  gameRef.current = game;
  const [dice, setDice] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [card, setCard] = useState<MarbleTownCard | null>(board.startTown);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [keyId, setKeyId] = useState<KeyId | null>(null);
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const slow = useSlowFlag(busy);
  const tile = board.tiles[game.me.pos];

  const towns = useMemo(() => board.towns, [board.towns]);

  function pushLog(line: string) {
    setLogs((prev) => [line, ...prev].slice(0, 8));
    setNote(line);
  }

  function showToast(line: string) {
    setToast(line);
    window.setTimeout(() => setToast(""), 2200);
  }

  async function loadTown(regionId: string) {
    const cached = gameRef.current.towns[regionId] || towns[regionId];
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
      setGame((prev) => ({ ...prev, towns: { ...prev.towns, [regionId]: data.data! } }));
      setCard(data.data);
      return data.data;
    } catch {
      setFetchError(t("marbleFail"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  function finishIfNeeded(next: GameState): GameState {
    if (next.me.cash < 0 || next.ai.cash < 0 || next.turn > MAX_TURNS) {
      return { ...next, phase: "over", me: { ...next.me, cash: Math.max(0, next.me.cash) }, ai: { ...next.ai, cash: Math.max(0, next.ai.cash) } };
    }
    return next;
  }

  function pay(side: Side, amount: number): Side {
    return { ...side, cash: side.cash - amount };
  }

  async function settleLand(who: Owner, pos: number, passedStart: boolean, warped = false) {
    const current = gameRef.current;
    const nextTile = board.tiles[pos];
    let next: GameState = {
      ...current,
      [who]: {
        ...current[who],
        pos,
        cash: current[who].cash + (passedStart ? MARBLE_PASS_START : 0),
      },
    };
    if (passedStart) pushLog(t("marblePassStart", { who: who === "me" ? t("marbleMe") : t("marbleBot") }));

    if (nextTile.kind === "start") {
      pushLog(t("marbleStartNote"));
      gameRef.current = next;
      setGame(next);
      return "done" as const;
    }

    if (nextTile.kind === "key") {
      const drawn = KEYS[Math.floor(Math.random() * KEYS.length)];
      setKeyId(drawn);
      const side = next[who];
      if (drawn === "surge") {
        const bonus = KEY_BONUS * side.owned.length;
        next = { ...next, [who]: { ...side, cash: side.cash + bonus } };
        pushLog(t("marbleKeySurge", { money: wonLabel(bonus) }));
      } else if (drawn === "inspect") {
        next = { ...next, [who]: pay(side, KEY_CHECK) };
        pushLog(t("marbleKeyInspect", { money: wonLabel(KEY_CHECK) }));
      } else if (drawn === "price") {
        const target = side.owned[0];
        if (target) {
          next = { ...next, doubled: { ...next.doubled, [target]: true } };
          pushLog(t("marbleKeyPrice", { place: next.towns[target]?.place || target }));
        } else {
          pushLog(t("marbleKeyPriceNone"));
        }
      } else if (drawn === "rent") {
        next = { ...next, [who]: pay(side, KEY_RENT) };
        pushLog(t("marbleKeyRent", { money: wonLabel(KEY_RENT) }));
      } else if (drawn === "exempt") {
        next = { ...next, [who]: { ...side, exempt: true } };
        pushLog(t("marbleKeyExempt"));
      } else {
        pushLog(t("marbleKeyWarp"));
      }
      next = finishIfNeeded(next);
      gameRef.current = next;
      if (who === "ai") {
        setGame(next.phase === "over" ? next : { ...next, phase: "ai" });
        if (next.phase === "over") return "over" as const;
        return drawn === "warp" ? ("warp" as const) : ("done" as const);
      }
      setGame({ ...next, phase: next.phase === "over" ? "over" : "key" });
      if (drawn === "warp" && next.phase !== "over") {
        return "warp" as const;
      }
      return next.phase === "over" ? ("over" as const) : ("key" as const);
    }

    if (!nextTile.regionId) {
      gameRef.current = next;
      setGame(next);
      return "done" as const;
    }
    const town = next.towns[nextTile.regionId] || (await loadTown(nextTile.regionId));
    if (!town) {
      gameRef.current = next;
      setGame(next);
      return "done" as const;
    }
    setCard(town);
    const owner = ownerOf(next, town.regionId);
    const actor = next[who];
    if (owner && owner !== who) {
      if (actor.exempt) {
        next = { ...next, [who]: { ...actor, exempt: false } };
        pushLog(t("marbleExemptUsed", { place: town.place }));
      } else {
        const toll = tollOf(next, town);
        const payer = pay(actor, toll);
        const other: Owner = who === "me" ? "ai" : "me";
        next = {
          ...next,
          [who]: payer,
          [other]: { ...next[other], cash: next[other].cash + toll },
        };
        if (who === "me") {
          pushLog(t("marbleTollPaid", { place: town.place, money: wonLabel(toll) }));
        } else {
          const line = t("marbleTollIncome", { money: wonLabel(toll) });
          pushLog(line);
          showToast(line);
        }
      }
    } else if (!owner) {
      pushLog(who === "me" ? t("marbleLandAsk", { place: town.place }) : t("marbleAiLand", { place: town.place }));
    } else {
      pushLog(t("marbleOwnLand", { place: town.place }));
    }
    if (town.crisis) {
      next = { ...next, [who]: pay(next[who], 8_000_000) };
      pushLog(t("marbleCrisis", { place: town.place }));
    }
    next = finishIfNeeded(next);
    gameRef.current = next;
    const needsDecide = who === "me" && next.phase !== "over" && ownerOf(next, town.regionId) !== "me";
    setGame({ ...next, phase: next.phase === "over" ? "over" : needsDecide ? "decide" : who === "me" ? "ai" : next.phase });
    void warped;
    if (next.phase === "over") return "over" as const;
    if (needsDecide) return "decide" as const;
    return "done" as const;
  }

  function animateMove(from: number, steps: number, done: (next: number, passed: boolean) => void) {
    setRolling(true);
    let ticks = 0;
    const timer = window.setInterval(() => {
      setDice(1 + Math.floor(Math.random() * 6));
      ticks += 1;
      if (ticks < 8) return;
      window.clearInterval(timer);
      setDice(steps);
      const next = (from + steps) % board.tiles.length;
      const passed = from + steps >= board.tiles.length;
      setRolling(false);
      done(next, passed);
    }, 70);
  }

  function roll() {
    if (rolling || busy || game.phase !== "roll") return;
    setFetchError("");
    const value = 1 + Math.floor(Math.random() * 6);
    animateMove(game.me.pos, value, (next, passed) => {
      void settleLand("me", next, passed).then((status) => {
        if (status === "done") endPlayerTurn();
      });
    });
  }

  function endPlayerTurn() {
    const current = gameRef.current;
    if (current.phase === "over") return;
    const waiting = { ...current, phase: "ai" as const };
    gameRef.current = waiting;
    setGame(waiting);
  }

  function buy() {
    const current = gameRef.current;
    if (!card || current.phase !== "decide") return;
    const owner = ownerOf(current, card.regionId);
    if (owner === "me") return;
    if (current.me.cash < card.buyPrice) {
      setNote(t("marbleNoCash"));
      return;
    }
    const next: GameState = {
      ...current,
      me: { ...current.me, cash: current.me.cash - card.buyPrice, owned: [...current.me.owned.filter((id) => id !== card.regionId), card.regionId] },
      ai: { ...current.ai, owned: current.ai.owned.filter((id) => id !== card.regionId) },
    };
    pushLog(owner === "ai" ? t("marbleTook", { place: card.place }) : t("marbleBought", { place: card.place }));
    gameRef.current = next;
    setGame(next);
    endPlayerTurn();
  }

  function pass() {
    if (gameRef.current.phase !== "decide" && gameRef.current.phase !== "key") return;
    pushLog(t("marblePassed"));
    endPlayerTurn();
  }

  async function confirmKey() {
    const current = gameRef.current;
    if (current.phase !== "key") return;
    if (keyId === "warp") {
      setKeyId(null);
      const status = await settleLand("me", GANGNAM_INDEX, false, true);
      if (status === "done") endPlayerTurn();
      return;
    }
    setKeyId(null);
    endPlayerTurn();
  }

  async function runAiTurn() {
    const current = gameRef.current;
    if (current.phase !== "ai") return;
    const value = 1 + Math.floor(Math.random() * 6);
    await new Promise<void>((resolve) => {
      animateMove(current.ai.pos, value, (next, passed) => {
        void settleLand("ai", next, passed).then(async (status) => {
          if (status === "warp") {
            await settleLand("ai", GANGNAM_INDEX, false, true);
          }
          const after = gameRef.current;
          if (after.phase !== "over") {
            const landed = board.tiles[after.ai.pos];
            if (landed.regionId) {
              const town = after.towns[landed.regionId];
              if (town && !ownerOf(after, town.regionId) && after.ai.cash >= town.buyPrice) {
                const bought: GameState = {
                  ...after,
                  ai: {
                    ...after.ai,
                    cash: after.ai.cash - town.buyPrice,
                    owned: [...after.ai.owned, town.regionId],
                  },
                };
                gameRef.current = bought;
                setGame(bought);
                pushLog(t("marbleAiBought", { place: town.place }));
              }
            }
          }
          const ready = gameRef.current;
          if (ready.phase !== "over") {
            const nextTurn = { ...ready, turn: ready.turn + 1, phase: ready.turn >= MAX_TURNS ? ("over" as const) : ("roll" as const) };
            const closed = finishIfNeeded(nextTurn);
            gameRef.current = closed.phase === "over" || nextTurn.phase === "over" ? { ...closed, phase: "over" } : nextTurn;
            setGame(gameRef.current);
          }
          setKeyId(null);
          resolve();
        });
      });
    });
  }

  useEffect(() => {
    if (game.phase !== "ai") return;
    const timer = window.setTimeout(() => {
      void runAiTurn();
    }, 700);
    return () => window.clearTimeout(timer);
    // AI 턴은 phase가 ai로 바뀔 때만 시작한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase]);

  function restart() {
    const next: GameState = {
      me: freshSide(),
      ai: freshSide(),
      doubled: {},
      turn: 1,
      phase: "roll",
      towns: board.towns,
    };
    gameRef.current = next;
    setGame(next);
    setDice(1);
    setCard(board.startTown);
    setNote("");
    setToast("");
    setLogs([]);
    setKeyId(null);
    setFetchError("");
  }

  const myAssets = assets(game, game.me);
  const aiAssets = assets(game, game.ai);
  const winner = myAssets === aiAssets ? "draw" : myAssets > aiAssets ? "me" : "ai";
  const canDecide = game.phase === "decide" && card && tile.regionId === card.regionId && ownerOf(game, card.regionId) !== "me";

  return (
    <main className="bonjeon-page marble-page">
      <p className="local-kicker">{t("marbleKicker")}</p>
      <h1>{t("marbleTitle")}</h1>
      <p className="local-lead">{t("marbleLead")}</p>
      <p className="geo-edition">
        {board.editionLabel} · 출처: GenRank.com <GenrankOut href={board.categoryUrl} label={t("marbleTitle")} />
      </p>
      <div className="marble-scoreboard">
        <p>
          {t("marbleMe")} · {wonLabel(game.me.cash)} · {t("marbleOwned", { n: game.me.owned.length })}
        </p>
        <p>
          {t("marbleBot")} · {wonLabel(game.ai.cash)} · {t("marbleOwned", { n: game.ai.owned.length })}
        </p>
      </div>
      <p className="marble-cash">{t("marbleTurn", { n: Math.min(game.turn, MAX_TURNS), total: MAX_TURNS })}</p>
      {toast ? <p className="marble-toast">{toast}</p> : null}
      {slow ? <DataStatusNotice status="slow" /> : null}
      {fetchError ? <DataStatusNotice status="error" message={fetchError} onRetry={() => tile.regionId && void loadTown(tile.regionId)} /> : null}

      <section className="marble-board" aria-label={t("marbleBoardAria")}>
        {board.tiles.map((item) => {
          const style = tilePos(item.index);
          const owner = item.regionId ? ownerOf(game, item.regionId) : null;
          return (
            <div
              key={item.index}
              className={`marble-tile${item.index === game.me.pos || item.index === game.ai.pos ? " is-here" : ""}${item.kind === "key" ? " is-key" : ""}${owner === "me" ? " is-owned" : ""}${owner === "ai" ? " is-ai" : ""}`}
              style={style}
            >
              {item.label}
              <span className="marble-tokens">
                {item.index === game.me.pos ? <span className="marble-token is-me" title={t("marbleMe")} /> : null}
                {item.index === game.ai.pos ? <span className="marble-token is-ai" title={t("marbleBot")} /> : null}
              </span>
            </div>
          );
        })}
        <div className="marble-center">
          <p className="marble-dice" aria-live="polite">
            {dice}
          </p>
          <button className="primary-btn" type="button" onClick={roll} disabled={rolling || busy || game.phase !== "roll"}>
            {game.phase === "ai" ? t("marbleAiTurn") : t("marbleRoll")}
          </button>
          <p className="marble-here">{t("marbleHere", { name: tile.label })}</p>
        </div>
      </section>

      {game.phase === "key" && keyId ? (
        <article className="marble-key-card">
          <h2>{t("marbleKeyTitle")}</h2>
          <p>{note}</p>
          <button className="primary-btn" type="button" onClick={() => void confirmKey()}>
            {t("marbleKeyOk")}
          </button>
        </article>
      ) : null}

      {card ? (
        <article className="geo-card marble-card">
          <h2>
            {card.place} <GenrankOut href={card.questionUrl} label={card.place} />
          </h2>
          {card.empty ? (
            <DataStatusNotice status="empty" />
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
              {canDecide ? (
                <div className="next-actions">
                  <button className="primary-btn" type="button" onClick={buy}>
                    {ownerOf(game, card.regionId) === "ai" ? t("marbleTake") : t("marbleBuy")}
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
      {note && game.phase !== "key" ? <p className="geo-note">{note}</p> : null}
      {logs.length ? (
        <ol className="marble-log">
          {logs.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      ) : null}

      {game.phase === "over" ? (
        <article className="marble-result">
          <h2>{winner === "draw" ? t("marbleDraw") : winner === "me" ? t("marbleWin") : t("marbleLose")}</h2>
          <p>{t("marbleAssets", { me: wonLabel(myAssets), ai: wonLabel(aiAssets) })}</p>
          <button className="primary-btn" type="button" onClick={restart}>
            {t("marbleAgain")}
          </button>
        </article>
      ) : null}
      <p>출처: GenRank.com</p>
    </main>
  );
}
