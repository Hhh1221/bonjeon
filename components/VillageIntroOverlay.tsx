"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";

const INTRO_KEY = "rankvillage:intro-seen:v1";
const FADE_AT_S = 1.8;
const FADE_MS = 1100;
const START_WAIT_MS = 3000;
const PLAY_LIMIT_MS = 6000;
const SCROLL_KEYS = [" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];

let boothsPrefetched = false;

/** 메인페이지 첫 방문이고 모션 줄이기 설정이 아닐 때만 true. */
export function shouldAutoPlayIntro(): boolean {
  if (window.location.pathname !== "/") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return !window.localStorage.getItem(INTRO_KEY);
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(INTRO_KEY, "1");
  } catch {
    // 저장소가 막혀 있으면 자동 재생 자체를 하지 않는다.
  }
}

/**
 * 재생이 실제로 시작되기 전까지는 투명하고 클릭도 통과시킨다.
 * 그래서 파일이 없거나 자동재생이 막히면 화면에 아무 흔적 없이 닫힌다.
 * onDone은 고정된 함수여야 한다.
 */
export function VillageIntroOverlay({ onDone }: { onDone: () => void }) {
  const { t } = useLocale();
  const router = useRouter();
  const [phase, setPhase] = useState<"wait" | "on" | "leaving">("wait");
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (boothsPrefetched) return;
    boothsPrefetched = true;
    router.prefetch("/claw");
    router.prefetch("/vs");
    router.prefetch("/roulette");
    router.prefetch("/updown");
    router.prefetch("/gap");
    router.prefetch("/rumor");
    router.prefetch("/bonjeon");
  }, [router]);

  useEffect(() => {
    let active = true;
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.play().catch(() => {
        if (active) onDone();
      });
    }
    return () => {
      active = false;
    };
  }, [onDone]);

  useEffect(() => {
    // 영상이 늦거나 중간에 멈춰도 화면을 붙잡아 두지 않는다.
    const timer =
      phase === "on"
        ? window.setTimeout(() => setPhase("leaving"), PLAY_LIMIT_MS)
        : window.setTimeout(onDone, phase === "wait" ? START_WAIT_MS : FADE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, onDone]);

  useEffect(() => {
    if (phase !== "on") return;
    const timer = window.setTimeout(() => setPhase((now) => (now === "on" ? "leaving" : now)), FADE_AT_S * 1000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "on") return;
    markSeen();
    const before = document.activeElement;
    rootRef.current?.focus({ preventScroll: true });
    // 인트로가 떠 있는 동안 뒤쪽 기계 조작 키가 반응하지 않게 먼저 받는다.
    const onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation();
      if (event.key === "Escape") {
        setPhase("leaving");
      } else if (event.key === "Tab") {
        event.preventDefault();
        skipRef.current?.focus();
      } else if (SCROLL_KEYS.includes(event.key) && event.target !== skipRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (before instanceof HTMLElement && before !== document.body && before.isConnected) {
        before.focus({ preventScroll: true });
      } else if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    };
  }, [phase]);

  function onTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime >= FADE_AT_S) setPhase((now) => (now === "on" ? "leaving" : now));
  }

  return (
    <div
      ref={rootRef}
      className={`intro-overlay is-${phase}`}
      role="dialog"
      aria-modal={phase === "on"}
      aria-hidden={phase !== "on"}
      aria-label={t("siteName")}
      tabIndex={-1}
    >
      <video
        ref={videoRef}
        className="intro-video"
        src="/intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        onPlaying={() => setPhase((now) => (now === "wait" ? "on" : now))}
        onTimeUpdate={onTimeUpdate}
        onEnded={() => setPhase("leaving")}
        onError={() => (phase === "wait" ? onDone() : setPhase("leaving"))}
      />
      {phase === "wait" ? null : (
        <button ref={skipRef} className="intro-skip" type="button" onClick={() => setPhase("leaving")}>
          {t("introSkip")}
        </button>
      )}
    </div>
  );
}
