"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { TourPhotoCredit } from "@/components/TourPhotoCredit";
import { VillageLogList } from "@/components/VillageLogList";
import { useLocale } from "@/components/LocaleProvider";
import { blindLineText, categoryName as localizedCategoryName, formatEdition, groupLabel, stampLabel, type Locale } from "@/lib/i18n";
import { CATEGORY_GROUPS, POPULAR_CATEGORY_KEYS, type CatalogCategory } from "@/lib/categories";
import { formatEditionDot } from "@/lib/dates";
import { CLAW_HEAD_RADIUS, clawHeadCenter, drawClaw, drawGlass, drawInterior, drawLights, drawParticles, drawPlush, type DrawParticle } from "@/lib/drawDolls";
import type { CapsuleDetailPayload, MachineCitation, MachineDoll } from "@/lib/machine";
import {
  CHUTE_RIGHT,
  CHUTE_X,
  CLAW_HOME_Y,
  CLAW_MAX_Y,
  dollInPrizeChute,
  markMotion,
  nudgeBodies,
  pileTop,
  spawnBodies,
  stepPhysics,
  wakeBodies,
  VIEW_H,
  VIEW_W,
  type Body,
} from "@/lib/physics";
import { isMuted, playChute, playClose, playCoin, playHit, playSlip, playTap, playToggleClick, playWin, setMotor, setMuted, silenceHits, unlockAudio } from "@/lib/sounds";
import { copyText } from "@/components/CopyQuestionsButton";
import { useModalPresence } from "@/components/modalPresence";
import type { ClawLocalPack } from "@/lib/clawLocal";
import { readVillageLog, saveVillageLog, VILLAGE_LOG_EVENT, type VillageLogItem } from "@/lib/villageLog";
import { bonjeonPairPath, bonjeonPath, brandPath, GENRANK_LINK, machinePath, naverMapUrl, naverSearchUrl, vsPairPath } from "@/lib/urls";

const SOUND_KEY = "ai-claw.muted";
const CHUTE_AIM = (CHUTE_X + CHUTE_RIGHT) / 2;


const KEY_OWNERS = 'input, textarea, select, [contenteditable="true"], button, a, summary';
const OPEN_LAYERS = ".overlay, .catalog-menu, .intro-overlay.is-on";

/** 입력칸·버튼·링크에서 누른 키와 모달·인트로가 열린 동안의 키는 집게 조작으로 쓰지 않는다. */
function keyBelongsElsewhere(event: KeyboardEvent) {
  if (event.target instanceof Element && event.target.closest(KEY_OWNERS)) return true;
  return document.querySelector(OPEN_LAYERS) !== null;
}

interface PullSnap {
  id: string;
  name: string;
  rank: number;
  category: string;
  mentionHit: number | null;
}

function brandWithParticle(name: string, locale: Locale) {
  if (locale !== "ko") return name;
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return `${name}와`;
  return (code - 0xac00) % 28 === 0 ? `${name}와` : `${name}과`;
}

function mentionHitOf(doll: MachineDoll | null | undefined): number | null {
  if (!doll || doll.aiTotal == null) return null;
  return doll.aiMentioned.length;
}

function previousPull(currentId: string, session: PullSnap[], log: VillageLogItem[], dolls: MachineDoll[]): PullSnap | null {
  for (let index = session.length - 1; index >= 0; index -= 1) {
    if (session[index].id === currentId) continue;
    const live = dolls.find((doll) => doll.id === session[index].id);
    return {
      ...session[index],
      name: live?.name || session[index].name,
      rank: live?.rank ?? session[index].rank,
      mentionHit: mentionHitOf(live) ?? session[index].mentionHit,
    };
  }
  const logged = log.find((item) => item.brandId !== currentId);
  if (!logged) return null;
  const live = dolls.find((doll) => doll.id === logged.brandId);
  return {
    id: logged.brandId,
    name: live?.name || logged.brandName,
    rank: live?.rank ?? logged.savedRank,
    category: logged.category,
    mentionHit: mentionHitOf(live),
  };
}

function PrizePlush({ doll }: { doll: MachineDoll }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = 160 * dpr;
    canvas.height = 128 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let raf = 0;
    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, 160, 128);
      drawPlush(ctx, { ...doll, x: 80, y: 62, tilt: 0, size: Math.max(doll.size, 40) }, Date.now());
      if (doll.rank <= 3) raf = window.requestAnimationFrame(paint);
    };
    void document.fonts.ready.then(() => document.fonts.load("700 16px SUITE")).then(paint);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [doll]);
  return <canvas ref={ref} className="prize-plush" width={160} height={128} draggable={false} aria-hidden="true" />;
}

export function ClawMachine({
  categoryKey,
  categoryName,
  weekStart,
  dolls,
  citations,
  genrankCategoryUrl,
  genrankWeekUrl,
  staleAt,
  catalog,
  initialDetails = null,
  bonjeonIds = [],
  localScene = null,
}: {
  categoryKey: string;
  categoryTab: string;
  categoryName: string;
  weekStart: string;
  dolls: MachineDoll[];
  citations: MachineCitation[];
  genrankCategoryUrl: string;
  genrankWeekUrl: string;
  staleAt?: string;
  catalog: CatalogCategory[];
  initialDetails?: CapsuleDetailPayload | null;
  bonjeonIds?: string[];
  localScene?: ClawLocalPack | null;
}) {
  const bonjeonIdSet = new Set(bonjeonIds);
  const router = useRouter();
  const { locale, t } = useLocale();
  const localeRef = useRef(locale);
  const tRef = useRef(t);
  localeRef.current = locale;
  tRef.current = t;
  const shownCategory = localScene ? localScene.regionName : localizedCategoryName(locale, categoryKey, categoryName);
  const [isPending, startTransition] = useTransition();
  const [switching, setSwitching] = useState(false);
  const [switchTimedOut, setSwitchTimedOut] = useState(false);
  const [details, setDetails] = useState<CapsuleDetailPayload | null>(initialDetails);
  const [detailState, setDetailState] = useState<"idle" | "loading" | "ready" | "error">(initialDetails ? "ready" : "idle");
  const detailRequest = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodiesRef = useRef<Body[]>(spawnBodies(dolls));
  const clawX = useRef(150);
  const clawY = useRef(CLAW_HOME_Y);
  const clawOpen = useRef(1);
  const phase = useRef<"idle" | "drop" | "lift" | "slip" | "carry" | "release">("idle");
  const held = useRef<Body | null>(null);
  const dropped = useRef<Body | null>(null);
  const slipRolled = useRef(false);
  const carryRolled = useRef(false);
  const missStreak = useRef(0);
  const switchTimer = useRef(0);
  const pendingKey = useRef("");
  const pityTimer = useRef(0);
  const moveDir = useRef(0);
  const bubble = useRef("");
  const swing = useRef(0);
  const swingV = useRef(0);
  const prevClawX = useRef(150);
  const wheel = useRef(0);
  const closeSnap = useRef(0);
  const particles = useRef<DrawParticle[]>([]);
  const coolUntil = useRef(0);
  const chaseUntil = useRef(0);
  const coolBar = useRef<HTMLElement | null>(null);
  const cabinetRef = useRef<HTMLDivElement | null>(null);
  const [caught, setCaught] = useState<MachineDoll | null>(null);
  const [dexOpen, setDexOpen] = useState(false);
  const [dex, setDex] = useState<VillageLogItem[]>([]);
  const [muted, setMutedState] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pityNote, setPityNote] = useState("");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const catalogBtnRef = useRef<HTMLButtonElement>(null);
  const [catalogPos, setCatalogPos] = useState({ top: 0, left: 16, width: 280, maxHeight: 320 });
  const [catalogGroup, setCatalogGroup] = useState<(typeof CATEGORY_GROUPS)[number]>("먹거리·장소");
  const [prizeDoll, setPrizeDoll] = useState<MachineDoll | null>(null);
  const [sessionPulls, setSessionPulls] = useState<PullSnap[]>([]);
  const prizeModal = useModalPresence(Boolean(caught));
  const dexModal = useModalPresence(dexOpen);
  const catalogModal = useModalPresence(catalogOpen);
  const dexGoal = dex.length;

  useEffect(() => {
    bodiesRef.current = spawnBodies(dolls);
    clawX.current = 150;
    clawY.current = CLAW_HOME_Y;
    clawOpen.current = 1;
    phase.current = "idle";
    held.current = null;
    dropped.current = null;
    missStreak.current = 0;
    setPityNote("");
    silenceHits(1200);
    setCaught(null);
    setSwitching(false);
    setSwitchTimedOut(false);
    window.clearTimeout(switchTimer.current);
    setDetails(initialDetails);
    setDetailState(initialDetails ? "ready" : "idle");
    detailRequest.current += 1;
  }, [dolls, categoryKey, weekStart, initialDetails]);

  useEffect(() => {
    return () => window.clearTimeout(switchTimer.current);
  }, []);

  const detailsRef = useRef<CapsuleDetailPayload | null>(initialDetails);
  const detailStateRef = useRef<"idle" | "loading" | "ready" | "error">(initialDetails ? "ready" : "idle");
  detailsRef.current = details;
  detailStateRef.current = detailState;

  const loadDetails = useCallback(async () => {
    if (localScene) return;
    if (detailsRef.current || detailStateRef.current === "loading" || detailStateRef.current === "ready") return;
    const requestId = detailRequest.current;
    detailStateRef.current = "loading";
    setDetailState("loading");
    try {
      const params = new URLSearchParams({ category: categoryKey, week: weekStart });
      const response = await fetch(`/api/capsule-detail?${params.toString()}`, { cache: "no-store" });
      const data = (await response.json()) as CapsuleDetailPayload & { ok?: boolean; message?: string };
      if (requestId !== detailRequest.current) return;
      if (!response.ok || data.ok === false || !Array.isArray(data.dolls)) {
        detailStateRef.current = "error";
        setDetailState("error");
        return;
      }
      const next = { citations: data.citations || [], dolls: data.dolls, staleAt: data.staleAt };
      detailsRef.current = next;
      detailStateRef.current = "ready";
      setDetails(next);
      setDetailState("ready");
    } catch {
      if (requestId !== detailRequest.current) return;
      detailStateRef.current = "error";
      setDetailState("error");
    }
  }, [categoryKey, weekStart, localScene]);

  function goMachine(key: string) {
    if (!key || key === categoryKey) return;
    setCatalogOpen(false);
    pendingKey.current = key;
    setSwitchTimedOut(false);
    setSwitching(true);
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(() => {
      setSwitching(false);
      setSwitchTimedOut(true);
    }, 10000);
    startTransition(() => {
      router.push(machinePath(key));
    });
  }

  function retrySwitch() {
    const key = pendingKey.current;
    if (!key) {
      window.location.reload();
      return;
    }
    goMachine(key);
  }

  const shownDolls = useMemo(() => {
    if (!details) return dolls;
    const byId = new Map(details.dolls.map((item) => [item.id, item]));
    return dolls.map((doll) => {
      const extra = byId.get(doll.id);
      return extra ? { ...doll, ...extra } : doll;
    });
  }, [details, dolls]);

  const shownCitations = details?.citations.length ? details.citations : citations;
  const detailPending = detailState === "loading" || detailState === "idle";
  const machineBusy = switching || isPending;
  const switchSlow = useSlowFlag(machineBusy);
  const detailSlow = useSlowFlag(detailState === "loading");

  useEffect(() => {
    const refresh = () => {
      try {
        setDex(readVillageLog());
      } catch {
        setDex([]);
      }
    };
    refresh();
    window.addEventListener(VILLAGE_LOG_EVENT, refresh);
    const storedMute = window.localStorage.getItem(SOUND_KEY) === "1";
    setMuted(storedMute);
    setMutedState(storedMute);
    return () => window.removeEventListener(VILLAGE_LOG_EVENT, refresh);
  }, []);

  const saveDex = useCallback(
    (doll: MachineDoll) => {
      try {
        setDex(
          saveVillageLog({
            category: categoryKey,
            brandId: doll.id,
            brandName: doll.name,
            savedRank: doll.rank,
            savedEdition: weekStart,
            source: "claw",
            savedAt: new Date().toISOString(),
          }),
        );
      } catch {
        /* 기록 저장이 실패해도 기계는 계속 움직인다 */
      }
    },
    [categoryKey, weekStart],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const fitCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width);
      const cssH = cssW * (VIEW_H / VIEW_W);
      const width = Math.max(1, Math.round(cssW * dpr));
      const height = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = width / VIEW_W;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    fitCanvas();
    silenceHits(1200);
    bodiesRef.current = spawnBodies(dolls);
    let frame = 0;
    let raf = 0;
    let cancelled = false;
    let fontsReady = false;

    const step = () => {
      if (cancelled || !fontsReady) return;
      frame += 1;
      if (phase.current !== "idle") moveDir.current = 0;
      const moving = Boolean(moveDir.current && phase.current === "idle");
      setMotor(moving && !isMuted());
      if (moving) {
        const nextX = clawX.current + moveDir.current * 3.2;
        clawX.current = Math.max(36, Math.min(VIEW_W - 36, nextX));
        wheel.current += moveDir.current * 0.35;
        if (clawX.current <= 36 || clawX.current >= VIEW_W - 36) moveDir.current = 0;
      }
      const accel = clawX.current - prevClawX.current;
      prevClawX.current = clawX.current;
      swingV.current += -accel * 0.045 - swing.current * 0.08;
      swingV.current *= phase.current === "drop" ? 0.78 : 0.9;
      swing.current = Math.max(-0.28, Math.min(0.28, swing.current + swingV.current));
      const clawDrawX = clawX.current + Math.sin(swing.current) * 10;

      if (closeSnap.current > 0) closeSnap.current -= 1;

      if (phase.current === "drop") {
        clawY.current += 4.4;
        clawOpen.current = 1;
        const tip = clawY.current + 24;
        const target = [...bodiesRef.current]
          .filter((body) => !body.inChute && !body.fallingPrize && Math.abs(body.x - clawDrawX) <= body.r * 1.15)
          .filter((body) => tip >= body.y - body.r * 0.15)
          .sort((a, b) => a.y - b.y || Math.abs(a.x - clawDrawX) - Math.abs(b.x - clawDrawX))[0];
        if (target || clawY.current >= CLAW_MAX_Y) {
          phase.current = "lift";
          closeSnap.current = 8;
          slipRolled.current = false;
          carryRolled.current = false;
          clawOpen.current = target ? 0.02 : 0.2;
          playClose();
          markMotion();
          if (target) {
            target.held = true;
            target.asleep = false;
            target.vx = 0;
            target.vy = 0;
            target.tilt = 0;
            const head = clawHeadCenter(clawX.current, clawY.current, swing.current);
            target.x = head.x;
            target.y = head.y + CLAW_HEAD_RADIUS + target.r * 0.78;
            held.current = target;
            chaseUntil.current = Date.now() + 1600;
          }
        }
      } else if (phase.current === "lift") {
        clawY.current -= 3.1;
        const heavy = Boolean(held.current && held.current.doll.rank <= 3);
        clawOpen.current = closeSnap.current > 4 ? -0.04 : 0.08;
        const jitter = heavy ? Math.sin(frame * 1.7) * 1.1 : 0;
        if (held.current) {
          const head = clawHeadCenter(clawX.current, clawY.current, swing.current, jitter);
          held.current.x = head.x;
          held.current.y = head.y + CLAW_HEAD_RADIUS + held.current.r * 0.78;
          held.current.tilt = 0;
          const clearedPile = held.current.y + held.current.r < pileTop(bodiesRef.current, held.current) - 4;
          if (!slipRolled.current && clearedPile) {
            slipRolled.current = true;
            const heavyDoll = held.current.doll.rank <= 3;
            const slipChance = heavyDoll
              ? missStreak.current >= 4
                ? 0.08
                : Math.max(0.12, held.current.doll.slipChance - missStreak.current * 0.22)
              : held.current.doll.slipChance;
            if (Math.random() < slipChance) {
              phase.current = "slip";
              clawOpen.current = 0.55;
              bubble.current = heavyDoll ? tRef.current("slipHeavy") : tRef.current("slipMiss");
              playSlip();
              if (heavyDoll) {
                missStreak.current += 1;
                setPityNote(tRef.current("pity"));
                window.clearTimeout(pityTimer.current);
                pityTimer.current = window.setTimeout(() => setPityNote(""), 2800);
              }
              for (let i = 0; i < 8; i += 1) {
                particles.current.push({
                  x: held.current.x,
                  y: held.current.y,
                  vx: (Math.random() - 0.5) * 2.4,
                  vy: -0.4 - Math.random() * 1.6,
                  life: 1,
                });
              }
              held.current.held = false;
              held.current.asleep = false;
              held.current.vy = 1.6;
              held.current.av = 0;
              held.current.tilt = 0;
              held.current.fallingPrize = false;
              held.current = null;
              wakeBodies(bodiesRef.current);
            }
          }
        }
        if (clawY.current <= CLAW_HOME_Y) {
          clawY.current = CLAW_HOME_Y;
          if (held.current) phase.current = "carry";
          else {
            phase.current = "idle";
            clawOpen.current = 1;
          }
        }
      } else if (phase.current === "slip") {
        clawY.current = Math.max(CLAW_HOME_Y, clawY.current - 3);
        clawOpen.current = 0.7;
        if (clawY.current <= CLAW_HOME_Y) {
          phase.current = "idle";
          clawOpen.current = 1;
          bubble.current = "";
        }
      } else if (phase.current === "carry" && held.current) {
        clawOpen.current = 0.08;
        if (!carryRolled.current && held.current.doll.rank <= 3) {
          carryRolled.current = true;
          const carryChance =
            missStreak.current >= 4 ? 0 : Math.max(0.08, 0.62 - missStreak.current * 0.16);
          if (Math.random() < carryChance) {
            phase.current = "slip";
            clawOpen.current = 0.55;
            bubble.current = tRef.current("slipHeavy");
            playSlip();
            missStreak.current += 1;
            setPityNote(tRef.current("pity"));
            window.clearTimeout(pityTimer.current);
            pityTimer.current = window.setTimeout(() => setPityNote(""), 2800);
            held.current.held = false;
            held.current.asleep = false;
            held.current.vy = 1.6;
            held.current.av = 0;
            held.current.tilt = 0;
            held.current.fallingPrize = false;
            held.current = null;
            wakeBodies(bodiesRef.current);
          }
        }
        if (phase.current === "carry" && held.current) {
          clawX.current += (CHUTE_AIM - clawX.current) * 0.12;
          const head = clawHeadCenter(clawX.current, clawY.current, swing.current);
          held.current.x = head.x;
          held.current.y = head.y + CLAW_HEAD_RADIUS + held.current.r * 0.78;
          if (Math.abs(clawX.current - CHUTE_AIM) < 2) {
            clawX.current = CHUTE_AIM;
            phase.current = "release";
            clawOpen.current = 1;
            held.current.held = false;
            held.current.vy = 1.2;
            held.current.inChute = true;
            held.current.fallingPrize = true;
            held.current.asleep = false;
            held.current.tilt = 0;
            dropped.current = held.current;
            held.current = null;
            playChute();
          }
        }
      } else if (phase.current === "release") {
        clawOpen.current = 1;
        const prize = dropped.current;
        if (prize && dollInPrizeChute(prize)) {
          const doll = prize.doll;
          bodiesRef.current = bodiesRef.current.filter((body) => body.doll.id !== doll.id);
          dropped.current = null;
          phase.current = "idle";
          playWin();
          missStreak.current = 0;
          setPityNote("");
          saveDex(doll);
          setSessionPulls((list) => [
            ...list,
            {
              id: doll.id,
              name: doll.name,
              rank: doll.rank,
              category: categoryKey,
              mentionHit: mentionHitOf(doll),
            },
          ]);
          chaseUntil.current = Date.now() + 1800;
          setCaught(doll);
        } else if (prize && !prize.inChute && Math.abs(prize.vy) < 0.4 && prize.y > VIEW_H * 0.55) {
          dropped.current = null;
          phase.current = "idle";
        }
      }

      const impact = stepPhysics(bodiesRef.current);
      playHit(impact);
      particles.current = particles.current
        .map((particle) => ({
          ...particle,
          x: particle.x + particle.vx,
          y: particle.y + particle.vy,
          vy: particle.vy + 0.12,
          life: particle.life - 0.06,
        }))
        .filter((particle) => particle.life > 0);
      const coolLeft = Math.max(0, coolUntil.current - Date.now());
      if (coolBar.current) coolBar.current.style.width = `${Math.round((coolLeft / 900) * 100)}%`;
      fitCanvas();

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#FBF9F4";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      ctx.imageSmoothingEnabled = true;
      drawInterior(ctx, tRef.current("chute"));
      drawLights(ctx, Date.now() < chaseUntil.current, Date.now());
      const heldBody = held.current;
      const ordered = [...bodiesRef.current].sort((a, b) => a.y - b.y);
      for (const body of ordered) {
        if (body.held) continue;
        drawPlush(ctx, { ...body.doll, x: body.x, y: body.y, tilt: body.tilt }, Date.now());
      }
      const heavyLift = phase.current === "lift" && heldBody && heldBody.doll.rank <= 3;
      const clawJitter = heavyLift ? Math.sin(frame * 1.7) * 1.1 : 0;
      const grip = heldBody ? { x: heldBody.x, y: heldBody.y, r: heldBody.r } : null;
      drawClaw(ctx, clawX.current, clawY.current, clawOpen.current, swing.current, wheel.current, clawJitter, grip);
      if (heldBody) {
        drawPlush(ctx, { ...heldBody.doll, x: heldBody.x, y: heldBody.y, tilt: heldBody.tilt }, Date.now());
        drawClaw(ctx, clawX.current, clawY.current, clawOpen.current, swing.current, wheel.current, clawJitter, grip, true);
      }
      drawParticles(ctx, particles.current);
      drawGlass(ctx);
      if (bubble.current) {
        ctx.fillStyle = "#FFFDF8";
        ctx.strokeStyle = "rgba(43, 36, 32, 0.18)";
        ctx.lineWidth = 1;
        ctx.font = "700 11px SUITE, Pretendard, sans-serif";
        const bubbleW = Math.min(VIEW_W - 16, Math.max(156, ctx.measureText(bubble.current).width + 20));
        ctx.beginPath();
        ctx.roundRect(clawDrawX - bubbleW / 2, Math.max(28, clawY.current - 34), bubbleW, 22, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#2B2420";
        ctx.textAlign = "center";
        ctx.fillText(bubble.current, clawDrawX, Math.max(28, clawY.current - 34) + 14);
      }
      raf = window.requestAnimationFrame(step);
    };
    void document.fonts.ready
      .then(() => document.fonts.load("700 16px SUITE"))
      .then(() => {
        if (cancelled) return;
        fontsReady = true;
        raf = window.requestAnimationFrame(step);
      });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(pityTimer.current);
      setMotor(false);
    };
  }, [dolls, saveDex]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (keyBelongsElsewhere(event)) return;
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") moveDir.current = -1;
      if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") moveDir.current = 1;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        dropClaw();
      }
    };
    const up = (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(event.key)) moveDir.current = 0;
    };
    const stopMove = () => {
      moveDir.current = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("pointerup", stopMove);
    window.addEventListener("pointercancel", stopMove);
    window.addEventListener("touchend", stopMove);
    window.addEventListener("touchcancel", stopMove);
    window.addEventListener("blur", stopMove);
    document.addEventListener("visibilitychange", stopMove);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("pointerup", stopMove);
      window.removeEventListener("pointercancel", stopMove);
      window.removeEventListener("touchend", stopMove);
      window.removeEventListener("touchcancel", stopMove);
      window.removeEventListener("blur", stopMove);
      document.removeEventListener("visibilitychange", stopMove);
    };
  });

  useEffect(() => {
    let last = 0;
    const onMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.abs(acc.x || 0) + Math.abs(acc.y || 0);
      if (mag > 18 && Date.now() - last > 700) {
        last = Date.now();
        nudge();
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  });

  function arm() {
    unlockAudio();
    playCoin();
  }

  function stopClawMove() {
    moveDir.current = 0;
  }

  function startClawMove(dir: -1 | 1, event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* iOS can reject capture after the pointer is already gone */
    }
    arm();
    if (phase.current !== "idle") {
      moveDir.current = 0;
      return;
    }
    moveDir.current = dir;
  }

  function blockNativePress(event: React.MouseEvent<HTMLButtonElement> | React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  /** 조작부에서 시작한 드래그가 아래 순위표 선택으로 번지지 않게 한다. 출처 목록은 복사할 수 있게 둔다. */
  function blockMachineDrag(event: React.MouseEvent<HTMLDivElement> | React.DragEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest(".source-fold")) return;
    event.preventDefault();
  }

  function dropClaw() {
    arm();
    moveDir.current = 0;
    if (phase.current !== "idle" || caught) return;
    markMotion();
    phase.current = "drop";
  }

  function nudge() {
    arm();
    if (Date.now() < coolUntil.current) return;
    coolUntil.current = Date.now() + 900;
    nudgeBodies(bodiesRef.current);
    silenceHits(800);
    const cabinet = cabinetRef.current;
    if (cabinet) {
      cabinet.classList.remove("shake");
      void cabinet.offsetWidth;
      cabinet.classList.add("shake");
      window.setTimeout(() => cabinet.classList.remove("shake"), 180);
    }
  }

  async function copyBoast(doll: MachineDoll) {
    const text = [
      t("boothMachine"),
      `${doll.name} · ${shownCategory} · GenRank.com ${t("rank", { rank: doll.rank })}`,
      `${formatEdition(locale, weekStart)} ${t("edition")}`,
      t("prizeNote"),
      t("sourceLine"),
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  function toggleMute() {
    unlockAudio();
    playToggleClick();
    const next = !isMuted();
    setMuted(next);
    setMutedState(next);
    if (next) setMotor(false);
    window.localStorage.setItem(SOUND_KEY, next ? "1" : "0");
  }

  function closeModals() {
    setCaught(null);
    setCopied(false);
    setDexOpen(false);
    setCatalogOpen(false);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModals();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useLayoutEffect(() => {
    if (!catalogOpen) return;
    const placeCatalog = () => {
      const button = catalogBtnRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const margin = 16;
      const width = Math.min(Math.max(rect.width, 260), window.innerWidth - margin * 2);
      let left = rect.left;
      if (left + width > window.innerWidth - margin) left = window.innerWidth - margin - width;
      if (left < margin) left = margin;
      const top = rect.bottom + 6;
      const maxHeight = Math.max(160, Math.min(window.innerHeight * 0.6, window.innerHeight - top - 8));
      setCatalogPos({ top, left, width, maxHeight });
    };
    placeCatalog();
    window.addEventListener("resize", placeCatalog);
    window.addEventListener("scroll", placeCatalog, true);
    return () => {
      window.removeEventListener("resize", placeCatalog);
      window.removeEventListener("scroll", placeCatalog, true);
    };
  }, [catalogOpen]);

  useEffect(() => {
    if (caught) void loadDetails();
  }, [caught, loadDetails]);

  const caughtShown = caught ? shownDolls.find((doll) => doll.id === caught.id) || caught : null;

  useEffect(() => {
    if (caughtShown) setPrizeDoll(caughtShown);
  }, [caughtShown]);

  const prizeCard = caughtShown || (prizeModal.mounted ? prizeDoll : null);
  const previous = prizeCard ? previousPull(prizeCard.id, sessionPulls, dex, shownDolls) : null;
  const nowMentions = mentionHitOf(prizeCard);
  const prevMentions = previous?.mentionHit ?? null;
  const mentionGap =
    nowMentions != null && prevMentions != null ? nowMentions - prevMentions : null;

  useEffect(() => {
    if (!prizeCard || prizeCard.aiTotal == null) return;
    setSessionPulls((list) => {
      if (!list.length) return list;
      const last = list[list.length - 1];
      const hit = prizeCard.aiMentioned.length;
      if (last.id !== prizeCard.id || last.mentionHit === hit) return list;
      return [...list.slice(0, -1), { ...last, mentionHit: hit }];
    });
  }, [prizeCard]);

  return (
    <div className="arcade">
      <p className="machine-hint">{t("machineHint")}</p>
      <div
        className="cabinet"
        ref={cabinetRef}
        onPointerDown={unlockAudio}
        onTouchStart={unlockAudio}
        onClick={unlockAudio}
        onMouseDown={blockMachineDrag}
        onDragStart={blockMachineDrag}
      >
        <div className="lightbox">
          <p className="machine-title">{t("boothMachine")}</p>
          <p className="edition-stamp">
            {formatEditionDot(weekStart)} {t("edition")}
          </p>
        </div>
        <div className="paper-tabs">
          <div className="cat-picker">
            {localScene ? (
              <p className="cat-display local-scene-name">{localScene.weatherBadge}</p>
            ) : (
            <button
              ref={catalogBtnRef}
              className="cat-display"
              type="button"
              aria-expanded={catalogOpen}
              aria-haspopup="listbox"
              onClick={() => setCatalogOpen((open) => !open)}
            >
              <i className="brass-dot" aria-hidden="true" />
              <span>{shownCategory}</span>
              <b aria-hidden="true">▾</b>
            </button>
            )}
          </div>
          {localScene ? null : (
            <>
          <button
            className="mini-key"
            type="button"
            onClick={() => {
              const pool = catalog.filter((item) => item.key !== categoryKey);
              const pick = pool[Math.floor(Math.random() * pool.length)] || catalog[0];
              if (pick) goMachine(pick.key);
            }}
          >
            {t("random")}
          </button>
          <button
            className="mini-key"
            type="button"
            onClick={() => {
              const index = POPULAR_CATEGORY_KEYS.indexOf(categoryKey as (typeof POPULAR_CATEGORY_KEYS)[number]);
              const next = POPULAR_CATEGORY_KEYS[(index + 1) % POPULAR_CATEGORY_KEYS.length];
              goMachine(next);
            }}
          >
            {t("popular5")}
          </button>
            </>
          )}
        </div>
        {staleAt ? <p className="stale-line">{t("staleMachine")}</p> : null}
        {switchSlow ? <DataStatusNotice status="slow" /> : null}
        {switchTimedOut ? <DataStatusNotice status="error" message={t("switchTimeout")} onRetry={retrySwitch} /> : null}
        {detailSlow ? <DataStatusNotice status="slow" /> : null}
        {detailState === "error" ? (
          <DataStatusNotice
            status="error"
            message={t("aiFail")}
            onRetry={() => {
              detailStateRef.current = "idle";
              setDetailState("idle");
              void loadDetails();
            }}
          />
        ) : null}
        {!dolls.length ? (
          <DataStatusNotice status="empty">
            <Link className="soft-btn" href={machinePath("places-cafes")}>
              {t("machineCafe")}
            </Link>
          </DataStatusNotice>
        ) : null}
        <div className="glass">
          <canvas
            ref={canvasRef}
            className="machine-canvas"
            draggable={false}
            width={VIEW_W}
            height={VIEW_H}
            style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
          />
          {machineBusy || switchTimedOut ? (
            <div className={`glass-loading${switchTimedOut ? " is-timeout" : ""}`} role="status" aria-live="polite">
              {switchTimedOut ? (
                <div className="switch-timeout">
                  <p>{t("switchTimeout")}</p>
                  <button className="retry-btn" type="button" onClick={retrySwitch}>
                    {t("retry")}
                  </button>
                  <button
                    className="retry-btn"
                    type="button"
                    onClick={() => {
                      window.clearTimeout(switchTimer.current);
                      setSwitchTimedOut(false);
                      setSwitching(false);
                    }}
                  >
                    {t("switchBack")}
                  </button>
                </div>
              ) : (
                <span>{t("switching")}</span>
              )}
            </div>
          ) : null}
          {pityNote ? (
            <p className="pity-toast" role="status" aria-live="polite">
              {pityNote}
            </p>
          ) : null}
        </div>
        <div className="controls">
          <button
            className="ctrl ctrl-touch ctrl-move"
            type="button"
            aria-label={t("moveLeft")}
            onContextMenu={blockNativePress}
            onPointerDown={(event) => startClawMove(-1, event)}
            onPointerUp={stopClawMove}
            onPointerCancel={stopClawMove}
            onLostPointerCapture={stopClawMove}
            onPointerLeave={stopClawMove}
            onTouchEnd={stopClawMove}
            onTouchCancel={stopClawMove}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <path d="M11.4 3.4 5.8 9l5.6 5.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            className="ctrl ctrl-touch ctrl-move"
            type="button"
            aria-label={t("moveRight")}
            onContextMenu={blockNativePress}
            onPointerDown={(event) => startClawMove(1, event)}
            onPointerUp={stopClawMove}
            onPointerCancel={stopClawMove}
            onLostPointerCapture={stopClawMove}
            onPointerLeave={stopClawMove}
            onTouchEnd={stopClawMove}
            onTouchCancel={stopClawMove}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <path d="M6.6 3.4 12.2 9l-5.6 5.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            className="ctrl drop ctrl-touch"
            type="button"
            onContextMenu={blockNativePress}
            onPointerDown={unlockAudio}
            onTouchStart={unlockAudio}
            onClick={dropClaw}
          >
            {t("drop")}
          </button>
          <button
            className="ctrl nudge ctrl-touch"
            type="button"
            onContextMenu={blockNativePress}
            onPointerDown={unlockAudio}
            onTouchStart={unlockAudio}
            onClick={() => {
              if (Date.now() < coolUntil.current) return;
              playTap();
              nudge();
            }}
          >
            {t("nudge")}
            <i
              className="cool-gauge"
              ref={(node) => {
                coolBar.current = node;
              }}
            />
          </button>
          <button className="ctrl ctrl-sub" type="button" onClick={() => setDexOpen(true)}>
            {t("dex")} ({dexGoal})
          </button>
          <button
            className="ctrl ctrl-sub"
            type="button"
            onPointerDown={unlockAudio}
            onTouchStart={unlockAudio}
            onClick={toggleMute}
          >
            {muted ? t("soundOff") : t("soundOn")}
          </button>
        </div>
        <details
          className="source-fold"
          onToggle={(event) => {
            if (event.currentTarget.open) void loadDetails();
          }}
        >
          <summary>{t("sourceFold")}</summary>
          <p>
            {shownCategory}
            <GenrankOut href={genrankCategoryUrl} label={t("ariaCategory", { name: shownCategory })} /> · {formatEdition(locale, weekStart)} {t("edition")} ·{" "}
            <a href={genrankWeekUrl} {...GENRANK_LINK}>
              {t("weekSource")}
            </a>
          </p>
          <ul className="source-lines">
            {shownDolls.map((doll) => (
              <li key={doll.id}>
                {doll.name} {t("rank", { rank: doll.rank })}
                <GenrankOut href={doll.genrankUrl} label={t("ariaPage", { name: doll.name })} /> · {formatEdition(locale, weekStart)}
                {detailPending && doll.aiTotal == null
                  ? ` · ${t("mentionLoading")}`
                  : doll.aiTotal == null
                    ? ` · ${t("mentionNone")}`
                    : ` · ${t("mentionCount", { hit: doll.aiMentioned.length, total: doll.aiTotal })}`}
                <GenrankOut short href={doll.genrankUrl} label={t("ariaMention", { name: doll.name })} />
              </li>
            ))}
          </ul>
          <p>
            {t("citationsLabel")}{" "}
            {detailPending && !shownCitations.length
              ? t("citationsLoading")
              : shownCitations.length
                ? shownCitations.map((item) => `${item.domain}${item.title ? ` · ${item.title}` : ""}`).join(" / ")
                : t("citationsEmpty")}
          </p>
        </details>
      </div>

      {prizeModal.mounted && prizeCard
        ? createPortal(
            <div className={`overlay${prizeModal.leaving ? " is-leaving" : ""}`} onClick={closeModals}>
              <article className="prize-card modal-panel" role="dialog" aria-modal="true" aria-label={prizeCard.name} onClick={(event) => event.stopPropagation()}>
                <div className="modal-head">
                  <button className="modal-x" type="button" aria-label={t("close")} onClick={closeModals}>
                    X
                  </button>
                </div>
                <div className="modal-body">
                  <PrizePlush doll={prizeCard} />
                  <div className="badge-row">
                    <span className="badge">{stampLabel(locale, prizeCard.stamp)}</span>
                    {prizeCard.blindSpot ? <span className="badge gold">{t("blindSpot")}</span> : null}
                  </div>
                  <h2>
                    <a href={prizeCard.genrankUrl} {...GENRANK_LINK}>
                      {prizeCard.name}
                    </a>
                    <GenrankOut href={prizeCard.genrankUrl} label={t("ariaPage", { name: prizeCard.name })} />
                  </h2>
                  <p className="record-line">
                    <a href={genrankCategoryUrl} {...GENRANK_LINK}>
                      {shownCategory}
                    </a>
                    <GenrankOut href={genrankCategoryUrl} label={t("ariaCategory", { name: shownCategory })} /> ·{" "}
                    <a href={prizeCard.genrankUrl} {...GENRANK_LINK}>
                      {t("rank", { rank: prizeCard.rank })}
                    </a>
                    <GenrankOut short href={prizeCard.genrankUrl} label={`${prizeCard.name} ${t("rank", { rank: prizeCard.rank })}`} /> · {formatEditionDot(weekStart)}
                  </p>
                  {localScene ? (
                    <p className="blind-line">{prizeCard.blindLine}</p>
                  ) : (
                    <>
                  <div className="ai-row">
                    <p className="stat">
                      {detailPending && prizeCard.aiTotal == null
                        ? t("aiLoading")
                        : prizeCard.aiTotal == null
                          ? t("aiFail")
                          : t("aiMention", { total: prizeCard.aiTotal, hit: prizeCard.aiMentioned.length })}
                      {prizeCard.aiTotal != null ? <GenrankOut short href={prizeCard.genrankUrl} label={t("ariaMention", { name: prizeCard.name })} /> : null}
                    </p>
                    {prizeCard.aiTotal ? (
                      <span className="ai-dots" title={prizeCard.aiMentioned.join(" · ") || t("aiNone")}>
                        {Array.from({ length: prizeCard.aiTotal }, (_, index) => (
                          <i
                            key={index}
                            className={index < prizeCard.aiMentioned.length ? "on" : ""}
                            style={{ animationDelay: `${index * 40}ms` }}
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>
                  {prizeCard.aiMentioned.length ? (
                    <details className="ai-names">
                      <summary>{t("aiShow")}</summary>
                      <p>{prizeCard.aiMentioned.join(" · ")}</p>
                    </details>
                  ) : null}
                  <p className="blind-line">{detailPending && prizeCard.aiTotal == null ? t("aiLoading") : blindLineText(locale, prizeCard)}</p>
                  <div className="fact-panel">
                    <p className="fact-label">{t("partners")}</p>
                    <div className="chip-row">
                      {prizeCard.partners.length ? (
                        prizeCard.partners.map((item) => (
                          <a className="chip" key={item.id} href={item.genrankUrl} {...GENRANK_LINK} aria-label={t("ariaPage", { name: item.name })}>
                            {item.name} {item.answers} · {t("grRecord")} ↗
                          </a>
                        ))
                      ) : (
                        <span className="chip muted">{detailPending ? t("partnersLoading") : t("partnersEmpty")}</span>
                      )}
                    </div>
                    {prizeCard.sources.length ? (
                      <>
                        <p className="fact-label">{t("sources")}</p>
                        <p className="cite-line">
                          {prizeCard.sources
                            .slice(0, 3)
                            .map((item) => item.domain)
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </>
                    ) : null}
                  </div>
                    </>
                  )}
                  {localScene ? (
                    <div className="local-prize">
                      {localScene.photoUrl ? (
                        <>
                          <img className="geo-photo is-sharp" src={localScene.photoUrl} alt={localScene.photoTitle} width={640} height={168} />
                          <TourPhotoCredit />
                        </>
                      ) : (
                        <p>{localScene.photoLabel}</p>
                      )}
                      <p>
                        {localScene.regionName} · {prizeCard.name} <GenrankOut href={prizeCard.genrankUrl} label={prizeCard.name} />{" "}
                        <GenrankOut href={localScene.questionUrl} label={localScene.regionName} />
                      </p>
                      <div className="next-actions">
                        <a className="soft-btn" href={naverMapUrl(`${localScene.mapQuery} ${prizeCard.name}`)} target="_blank" rel="noopener noreferrer">
                          {t("clawMapSearch")}
                        </a>
                        <button
                          className="soft-btn"
                          type="button"
                          onClick={() => {
                            const shop = localScene.shops.find((item) => item.id === prizeCard.id);
                            const text = `${localScene.weatherBadge}\n${localScene.regionName} · ${prizeCard.name}${shop ? ` · ${shop.share}%` : ""}\n${localScene.photoTitle}\n출처: GenRank.com`;
                            void copyText(text).then((ok) => setCopied(ok));
                          }}
                        >
                          {copied ? t("copied") : t("clawCopyCourse")}
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <p className="saved-note">{localScene ? t("clawLocalSaved") : t("savedDex")}</p>
                  {localScene ? null : previous ? (
                    <div className="prize-compare">
                      <p>
                        {t("prizeVsLine", {
                          now: prizeCard.name,
                          nowRank: prizeCard.rank,
                          prev: previous.name,
                          prevRank: previous.rank,
                        })}
                      </p>
                      {mentionGap != null ? (
                        <p>
                          {mentionGap > 0
                            ? t("prizeAiMoreNow", { n: mentionGap })
                            : mentionGap < 0
                              ? t("prizeAiMorePrev", { n: Math.abs(mentionGap) })
                              : t("prizeAiSame")}
                        </p>
                      ) : null}
                    </div>
                  ) : localScene ? null : (
                    <p className="prize-hint">{t("prizeNeedOne", { brand: brandWithParticle(prizeCard.name, locale) })}</p>
                  )}
                  <div className="next-actions">
                    {localScene ? null : previous && bonjeonIdSet.has(prizeCard.id) && bonjeonIdSet.has(previous.id) ? (
                      <Link className="primary-btn" href={bonjeonPairPath(prizeCard.id, previous.id)}>
                        {t("prizeCompareBonjeon")}
                      </Link>
                    ) : previous && !bonjeonIdSet.has(prizeCard.id) && bonjeonIdSet.has(previous.id) ? (
                      <Link className="primary-btn" href={bonjeonPath(previous.id)}>
                        {t("prizeCheckBonjeon")}
                      </Link>
                    ) : previous && !bonjeonIdSet.has(prizeCard.id) && !bonjeonIdSet.has(previous.id) ? (
                      <Link
                        className="primary-btn"
                        href={
                          previous.category === categoryKey
                            ? vsPairPath(categoryKey, previous.id, prizeCard.id)
                            : `/vs?category=${encodeURIComponent(categoryKey)}`
                        }
                      >
                        {t("prizeVsMore")}
                      </Link>
                    ) : null}
                    {!localScene && bonjeonIdSet.has(prizeCard.id) ? (
                      <Link
                        className={previous && bonjeonIdSet.has(previous.id) ? "soft-btn" : "primary-btn"}
                        href={bonjeonPath(prizeCard.id)}
                      >
                        {previous && !bonjeonIdSet.has(previous.id) ? t("prizeCheckBonjeon") : t("bonjeonLink")}
                      </Link>
                    ) : null}
                    <button
                      className={previous || bonjeonIdSet.has(prizeCard.id) ? "soft-btn" : "primary-btn"}
                      type="button"
                      onClick={() => {
                        setCaught(null);
                        setCopied(false);
                      }}
                    >
                      {t("playAgain")}
                    </button>
                  </div>
                  {localScene ? null : (
                  <div className="text-links">
                    <button type="button" onClick={() => copyBoast(prizeCard)}>
                      {copied ? t("copied") : t("copyBoast")}
                    </button>
                    <Link href={`${brandPath(prizeCard.id)}?category=${encodeURIComponent(categoryKey)}`}>{t("brandDetail")}</Link>
                    <a href={naverSearchUrl(prizeCard.name)} target="_blank" rel="noopener noreferrer">
                      {t("naverSearch")}
                    </a>
                  </div>
                  )}
                  <p className="fine">
                    <a href={prizeCard.genrankUrl} {...GENRANK_LINK}>
                      {t("genrankOriginal")}
                    </a>
                    {" · "}
                    {t("prizeNote")}
                  </p>
                </div>
                <p className="fine modal-foot">{t("sourceLine")}</p>
              </article>
            </div>,
            document.body,
          )
        : null}

      {dexModal.mounted
        ? createPortal(
            <div className={`overlay${dexModal.leaving ? " is-leaving" : ""}`} onClick={closeModals}>
              <article className="guide-card log-modal modal-panel" onClick={(event) => event.stopPropagation()}>
                <VillageLogList onClose={closeModals} />
              </article>
            </div>,
            document.body,
          )
        : null}

      {catalogModal.mounted && typeof document !== "undefined"
        ? createPortal(
            <>
              <button className="catalog-dismiss" type="button" aria-label={t("close")} onClick={closeModals} />
              <article
                className={`catalog-menu${catalogModal.leaving ? " is-leaving" : ""}`}
                style={{
                  top: catalogPos.top,
                  left: catalogPos.left,
                  width: catalogPos.width,
                  maxHeight: catalogPos.maxHeight,
                }}
              >
                <div className="catalog-sticky">
                  <button className="modal-x" type="button" aria-label={t("close")} onClick={closeModals}>
                    X
                  </button>
                  <div className="catalog-heading">
                    <h2>{t("catalogTitle", { count: catalog.length })}</h2>
                    <p className="catalog-note">{t("catalogNote")}</p>
                  </div>
                  <div className="group-tabs">
                    {CATEGORY_GROUPS.map((group) => (
                      <button
                        key={group}
                        className={`group-tab${catalogGroup === group ? " on" : ""}`}
                        type="button"
                        onClick={() => setCatalogGroup(group)}
                      >
                        {groupLabel(locale, group)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="catalog-chips">
                  {catalog.some((item) => item.group === catalogGroup) ? null : (
                    <div className="empty-note" role="status">
                      <p>{t(catalog.length ? "catalogGroupEmpty" : "catalogEmpty")}</p>
                      <button className="soft-btn" type="button" onClick={closeModals}>
                        {t("switchBack")}
                      </button>
                    </div>
                  )}
                  {catalog
                    .filter((item) => item.group === catalogGroup)
                    .map((item) => (
                      <Link
                        key={item.key}
                        className={`chip-link${item.key === categoryKey ? " on" : ""}`}
                        href={machinePath(item.key)}
                        prefetch={false}
                        onClick={(event) => {
                          event.preventDefault();
                          setCatalogOpen(false);
                          if (item.key !== categoryKey) goMachine(item.key);
                        }}
                      >
                        {localizedCategoryName(locale, item.key, item.name)}
                      </Link>
                    ))}
                </div>
              </article>
            </>,
            document.body,
          )
        : null}
    </div>
  );
}
