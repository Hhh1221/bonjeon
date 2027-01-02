"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import type { MarbleBoard, MarbleTownCard } from "@/lib/marbleShared";
import { MARBLE_PASS_START, MARBLE_START_CASH } from "@/lib/marbleShared";

const MAX_TURNS = 15;
const GANGNAM_INDEX = 1;
const KEY_BONUS = 25_000_000;
const KEY_CHECK = 25_000_000;
const KEY_RENT = 20_000_000;
const LEVEL_MULT = { 1: 1, 2: 2, 3: 3.5 } as const;

type Owner = "me" | "ai";
type Phase = "PLAYER_ROLL" | "PLAYER_ACTION" | "AI_TURN" | "GAME_OVER";
type KeyId = "surge" | "inspect" | "price" | "warp" | "rent" | "exempt";
type Level = 1 | 2 | 3;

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
  levels: Record<string, Level>;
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

function freshGame(towns: Record<string, MarbleTownCard>): GameState {
  return {
    me: freshSide(),
    ai: freshSide(),
    levels: {},
    doubled: {},
    turn: 1,
    phase: "PLAYER_ROLL",
    towns,
  };
}

function ownerOf(game: GameState, regionId: string): Owner | null {
  if (game.me.owned.includes(regionId)) return "me";
  if (game.ai.owned.includes(regionId)) return "ai";
  return null;
}

function levelOf(game: GameState, regionId: string): Level {
  return game.levels[regionId] || 1;
}

function upgradeCost(town: MarbleTownCard): number {
  return Math.max(10_000_000, Math.round(town.buyPrice * 0.6));
}

function townWorth(game: GameState, regionId: string): number {
  const town = game.towns[regionId];
  if (!town) return 0;
  const level = levelOf(game, regionId);
  return town.buyPrice + (level - 1) * upgradeCost(town);
}

function assets(game: GameState, side: Side): number {
  return side.cash + side.owned.reduce((sum, id) => sum + townWorth(game, id), 0);
}

function tollOf(game: GameState, town: MarbleTownCard): number {
  const base = town.toll * LEVEL_MULT[levelOf(game, town.regionId)];
  return Math.round(game.doubled[town.regionId] ? base * 2 : base);
}

function BuildingMark({ level, owner }: { level: Level; owner: Owner }) {
  const fill = owner === "me" ? "#1f4d3e" : "#b84a39";
  return (
    <span className="marble-build">
      <svg viewBox="0 0 18 16" width="18" height="16" aria-hidden="true">
        <rect x="2" y="10" width="14" height="5" fill={fill} />
        {level >= 2 ? <rect x="4" y="6" width="10" height="4" fill={fill} /> : null}
        {level >= 3 ? <rect x="6" y="2" width="6" height="4" fill={fill} /> : null}
      </svg>
      <span className={`marble-lv${owner === "ai" ? " is-ai" : ""}`}>Lv.{level}</span>
    </span>
  );
}

export function MarbleGame({ board }: { board: MarbleBoard }) {
  const { t } = useLocale();
  const [game, setGame] = useState<GameState>(() => freshGame(board.towns));
  const gameRef = useRef(game);
  const [dice, setDice] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [card, setCard] = useState<MarbleTownCard | null>(board.startTown);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const slow = useSlowFlag(busy);
  const moveTimer = useRef<number | null>(null);
  const aiTimer = useRef<number | null>(null);
  const watchdog = useRef<number | null>(null);
  const watchdogRetry = useRef<number | null>(null);
  const aiRunning = useRef(false);
  const towns = useMemo(() => board.towns, [board.towns]);
  const tile = board.tiles[game.me.pos];

  function commit(next: GameState) {
    gameRef.current = next;
    setGame(next);
  }

  function pushLog(line: string) {
    setLogs((prev) => [line, ...prev].slice(0, 10));
    setNote(line);
  }

  function showToast(line: string) {
    setToast(line);
    window.setTimeout(() => setToast(""), 2200);
  }

  function clearTimers() {
    if (moveTimer.current != null) window.clearInterval(moveTimer.current);
    if (aiTimer.current != null) window.clearTimeout(aiTimer.current);
    if (watchdog.current != null) window.clearTimeout(watchdog.current);
    if (watchdogRetry.current != null) window.clearTimeout(watchdogRetry.current);
    moveTimer.current = null;
    aiTimer.current = null;
    watchdog.current = null;
    watchdogRetry.current = null;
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
      const next = { ...gameRef.current, towns: { ...gameRef.current.towns, [regionId]: data.data } };
      commit(next);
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
      return {
        ...next,
        phase: "GAME_OVER",
        me: { ...next.me, cash: Math.max(0, next.me.cash) },
        ai: { ...next.ai, cash: Math.max(0, next.ai.cash) },
      };
    }
    return next;
  }

  function goAiTurn(next: GameState) {
    const closed = finishIfNeeded(next);
    if (closed.phase === "GAME_OVER") {
      commit(closed);
      return;
    }
    commit({ ...closed, phase: "AI_TURN" });
  }

  function showPlayerCard(next: GameState) {
    const regionId = board.tiles[next.me.pos]?.regionId;
    if (regionId && next.towns[regionId]) setCard(next.towns[regionId]);
    else setCard(board.startTown);
  }

  function finishAiTurn() {
    const current = gameRef.current;
    if (current.phase !== "AI_TURN") return;
    const nextTurn = current.turn + 1;
    if (nextTurn > MAX_TURNS) {
      const over = finishIfNeeded({ ...current, turn: nextTurn, phase: "GAME_OVER" });
      commit(over);
      showPlayerCard(over);
      return;
    }
    const ready = finishIfNeeded({ ...current, turn: nextTurn, phase: "PLAYER_ROLL" });
    const next = ready.phase === "GAME_OVER" ? ready : { ...ready, phase: "PLAYER_ROLL" as const };
    commit(next);
    showPlayerCard(next);
  }

  async function settleLand(who: Owner, pos: number, passedStart: boolean): Promise<"action" | "done" | "over"> {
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
      commit(next);
      return "done";
    }

    if (nextTile.kind === "key") {
      const drawn = KEYS[Math.floor(Math.random() * KEYS.length)];
      const side = next[who];
      if (drawn === "surge") {
        const bonus = KEY_BONUS * side.owned.length;
        next = { ...next, [who]: { ...side, cash: side.cash + bonus } };
        pushLog(t("marbleKeySurge", { money: wonLabel(bonus) }));
      } else if (drawn === "inspect") {
        next = { ...next, [who]: { ...side, cash: side.cash - KEY_CHECK } };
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
        next = { ...next, [who]: { ...side, cash: side.cash - KEY_RENT } };
        pushLog(t("marbleKeyRent", { money: wonLabel(KEY_RENT) }));
      } else if (drawn === "exempt") {
        next = { ...next, [who]: { ...side, exempt: true } };
        pushLog(t("marbleKeyExempt"));
      } else {
        pushLog(t("marbleKeyWarp"));
        commit(next);
        return settleLand(who, GANGNAM_INDEX, false);
      }
      next = finishIfNeeded(next);
      commit(next);
      return next.phase === "GAME_OVER" ? "over" : "done";
    }

    if (!nextTile.regionId) {
      commit(next);
      return "done";
    }

    const town = next.towns[nextTile.regionId] || (await loadTown(nextTile.regionId));
    if (!town) {
      commit(next);
      return "done";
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
        const other: Owner = who === "me" ? "ai" : "me";
        next = {
          ...next,
          [who]: { ...actor, cash: actor.cash - toll },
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
      if (town.crisis) {
        next = { ...next, [who]: { ...next[who], cash: next[who].cash - 8_000_000 } };
        pushLog(t("marbleCrisis", { place: town.place }));
      }
      next = finishIfNeeded(next);
      commit(next);
      return next.phase === "GAME_OVER" ? "over" : "done";
    }

    if (!owner) {
      pushLog(who === "me" ? t("marbleLandAsk", { place: town.place }) : t("marbleAiLand", { place: town.place }));
    } else if (levelOf(next, town.regionId) >= 3) {
      pushLog(t("marbleMaxLand", { place: town.place }));
    } else {
      pushLog(who === "me" ? t("marbleUpgradeAsk", { place: town.place, lv: levelOf(next, town.regionId) }) : t("marbleAiLand", { place: town.place }));
    }
    if (town.crisis) {
      next = { ...next, [who]: { ...next[who], cash: next[who].cash - 8_000_000 } };
      pushLog(t("marbleCrisis", { place: town.place }));
    }
    next = finishIfNeeded(next);
    commit(next);
    if (next.phase === "GAME_OVER") return "over";
    const canAct = who === "me" && (!owner || (owner === "me" && levelOf(next, town.regionId) < 3));
    return canAct ? "action" : "done";
  }

  function animateMove(from: number, steps: number, done: (next: number, passed: boolean) => void) {
    if (moveTimer.current != null) window.clearInterval(moveTimer.current);
    setRolling(true);
    let ticks = 0;
    moveTimer.current = window.setInterval(() => {
      setDice(1 + Math.floor(Math.random() * 6));
      ticks += 1;
      if (ticks < 8) return;
      if (moveTimer.current != null) window.clearInterval(moveTimer.current);
      moveTimer.current = null;
      setDice(steps);
      const next = (from + steps) % board.tiles.length;
      const passed = from + steps >= board.tiles.length;
      setRolling(false);
      done(next, passed);
    }, 70);
  }

  function roll() {
    if (rolling || busy || gameRef.current.phase !== "PLAYER_ROLL") return;
    setFetchError("");
    const value = 1 + Math.floor(Math.random() * 6);
    animateMove(gameRef.current.me.pos, value, (next, passed) => {
      void settleLand("me", next, passed).then((status) => {
        if (status === "over") return;
        if (status === "action") {
          commit({ ...gameRef.current, phase: "PLAYER_ACTION" });
          return;
        }
        goAiTurn(gameRef.current);
      });
    });
  }

  function buyOrUpgrade() {
    const current = gameRef.current;
    if (!card || current.phase !== "PLAYER_ACTION") return;
    const owner = ownerOf(current, card.regionId);
    if (!owner) {
      if (current.me.cash < card.buyPrice) {
        setNote(t("marbleNoCash"));
        return;
      }
      const next: GameState = {
        ...current,
        me: { ...current.me, cash: current.me.cash - card.buyPrice, owned: [...current.me.owned, card.regionId] },
        levels: { ...current.levels, [card.regionId]: 1 },
      };
      pushLog(t("marbleBought", { place: card.place }));
      goAiTurn(next);
      return;
    }
    if (owner !== "me") return;
    const level = levelOf(current, card.regionId);
    if (level >= 3) return;
    const cost = upgradeCost(card);
    if (current.me.cash < cost) {
      setNote(t("marbleNoCash"));
      return;
    }
    const nextLevel = (level + 1) as Level;
    const next: GameState = {
      ...current,
      me: { ...current.me, cash: current.me.cash - cost },
      levels: { ...current.levels, [card.regionId]: nextLevel },
    };
    pushLog(t("marbleUpgraded", { place: card.place, lv: nextLevel }));
    goAiTurn(next);
  }

  function pass() {
    if (gameRef.current.phase !== "PLAYER_ACTION") return;
    pushLog(t("marblePassed"));
    goAiTurn(gameRef.current);
  }

  function applyAiBuild() {
    const after = gameRef.current;
    if (after.phase === "GAME_OVER") return;
    const landed = board.tiles[after.ai.pos];
    if (!landed.regionId) return;
    const town = after.towns[landed.regionId];
    if (!town) return;
    const owner = ownerOf(after, town.regionId);
    if (!owner && after.ai.cash >= town.buyPrice) {
      commit({
        ...after,
        ai: { ...after.ai, cash: after.ai.cash - town.buyPrice, owned: [...after.ai.owned, town.regionId] },
        levels: { ...after.levels, [town.regionId]: 1 },
      });
      pushLog(t("marbleAiBought", { place: town.place }));
      return;
    }
    if (owner === "ai") {
      const level = levelOf(after, town.regionId);
      const cost = upgradeCost(town);
      if (level < 3 && after.ai.cash >= cost) {
        const nextLevel = (level + 1) as Level;
        commit({
          ...after,
          ai: { ...after.ai, cash: after.ai.cash - cost },
          levels: { ...after.levels, [town.regionId]: nextLevel },
        });
        pushLog(t("marbleAiUpgraded", { place: town.place, lv: nextLevel }));
      }
    }
  }

  async function runAiTurn() {
    if (aiRunning.current) return;
    if (gameRef.current.phase !== "AI_TURN") return;
    aiRunning.current = true;
    try {
      const value = 1 + Math.floor(Math.random() * 6);
      await new Promise<void>((resolve) => {
        animateMove(gameRef.current.ai.pos, value, (next, passed) => {
          void settleLand("ai", next, passed)
            .then((status) => {
              if (status !== "over") applyAiBuild();
              if (gameRef.current.phase !== "GAME_OVER") finishAiTurn();
            })
            .catch(() => {
              if (gameRef.current.phase !== "GAME_OVER") finishAiTurn();
            })
            .finally(() => resolve());
        });
      });
    } catch {
      if (gameRef.current.phase === "AI_TURN") finishAiTurn();
    } finally {
      aiRunning.current = false;
      setRolling(false);
    }
  }

  useEffect(() => {
    if (game.phase !== "AI_TURN") {
      if (aiTimer.current != null) window.clearTimeout(aiTimer.current);
      if (watchdog.current != null) window.clearTimeout(watchdog.current);
      if (watchdogRetry.current != null) window.clearTimeout(watchdogRetry.current);
      aiTimer.current = null;
      watchdog.current = null;
      watchdogRetry.current = null;
      return;
    }
    if (aiTimer.current != null) return;
    aiTimer.current = window.setTimeout(() => {
      aiTimer.current = null;
      void runAiTurn();
    }, 700);
    watchdog.current = window.setTimeout(() => {
      watchdog.current = null;
      if (gameRef.current.phase !== "AI_TURN") return;
      if (!aiRunning.current) void runAiTurn();
      watchdogRetry.current = window.setTimeout(() => {
        watchdogRetry.current = null;
        if (gameRef.current.phase === "AI_TURN") finishAiTurn();
      }, 2500);
    }, 8000);
    // AI 턴 타이머는 phase가 AI_TURN일 때만 한 번 건다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase]);

  useEffect(() => () => clearTimers(), []);

  function restart() {
    clearTimers();
    aiRunning.current = false;
    commit(freshGame(board.towns));
    setDice(1);
    setRolling(false);
    setCard(board.startTown);
    setNote("");
    setToast("");
    setLogs([]);
    setFetchError("");
  }

  const myAssets = assets(game, game.me);
  const aiAssets = assets(game, game.ai);
  const winner = myAssets === aiAssets ? "draw" : myAssets > aiAssets ? "me" : "ai";
  const actionOwner = card ? ownerOf(game, card.regionId) : null;
  const actionLevel = card ? levelOf(game, card.regionId) : 1;
  const canAct =
    game.phase === "PLAYER_ACTION" &&
    !!card &&
    tile.regionId === card.regionId &&
    (actionOwner == null || (actionOwner === "me" && actionLevel < 3));

  return (
    <main className="bonjeon-page marble-page">
      <p className="local-kicker">{t("marbleKicker")}</p>
      <h1>{t("marbleTitle")}</h1>
      <p className="local-lead">{t("marbleLead")}</p>
      <p className="geo-edition">
        {board.editionLabel} · 출처: GenRank.com <GenrankOut href={board.categoryUrl} label={t("marbleTitle")} />
      </p>
      {game.phase === "AI_TURN" ? <p className="marble-ai-banner">{t("marbleAiRolling")}</p> : null}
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
          const level = item.regionId && owner ? levelOf(game, item.regionId) : null;
          return (
            <div
              key={item.index}
              className={`marble-tile${item.index === game.me.pos || item.index === game.ai.pos ? " is-here" : ""}${item.kind === "key" ? " is-key" : ""}${owner === "me" ? " is-owned" : ""}${owner === "ai" ? " is-ai" : ""}`}
              style={style}
            >
              <span className="marble-tile-name">{item.label}</span>
              {owner && level ? <BuildingMark level={level} owner={owner} /> : null}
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
          <button className="primary-btn" type="button" onClick={roll} disabled={rolling || busy || game.phase !== "PLAYER_ROLL"}>
            {game.phase === "AI_TURN" ? t("marbleAiTurn") : t("marbleRoll")}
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
              {canAct ? (
                <div className="next-actions">
                  <button className="primary-btn" type="button" onClick={buyOrUpgrade}>
                    {actionOwner === "me" ? t("marbleUpgrade") : t("marbleBuyUpgrade")}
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
      {logs.length ? (
        <ol className="marble-log">
          {logs.map((line, index) => (
            <li key={`${index}-${line}`}>{line}</li>
          ))}
        </ol>
      ) : null}

      {game.phase === "GAME_OVER" ? (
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
