"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocale } from "@/components/LocaleProvider";
import { shouldAutoPlayIntro, VillageIntroOverlay } from "@/components/VillageIntroOverlay";
import { VillageLogList } from "@/components/VillageLogList";
import { useModalPresence } from "@/components/modalPresence";
import { BOOTHS, boothForPath } from "@/lib/booths";
import { feedbackText } from "@/lib/i18n";
import { boothName, boothSummary } from "@/lib/uiCopy";
import { genrankHomeUrl, kakaoOpenChatUrl } from "@/lib/urls";

type PaneMove = "none" | "within" | "forward" | "back";

function paneMove(from: string, to: string): PaneMove {
  if (from === to) return "within";
  const order = BOOTHS.map((item) => item.id as string);
  return order.indexOf(to) > order.indexOf(from) ? "forward" : "back";
}

export function VillageShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const booth = boothForPath(path);
  const { locale, t } = useLocale();
  const [trail, setTrail] = useState<{ path: string; boothId: string; move: PaneMove }>({ path, boothId: booth.id, move: "none" });
  if (trail.path !== path) setTrail({ path, boothId: booth.id, move: paneMove(trail.boothId, booth.id) });
  const [introOn, setIntroOn] = useState(false);
  const closeIntro = useCallback(() => setIntroOn(false), []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const guideModal = useModalPresence(guideOpen);
  const logModal = useModalPresence(logOpen);
  const [feedback, setFeedback] = useState("");
  const [feedbackNote, setFeedbackNote] = useState("");
  const lines =
    booth.id === "bonjeon"
      ? [t("guideBonjeon1"), t("guideBonjeon2"), t("guideBonjeon3")]
      : booth.id === "vs"
        ? [t("guideVs1"), t("guideVs2"), t("guideVs3")]
        : booth.id === "gap"
          ? [t("guideGap1"), t("guideGap2"), t("guideGap3")]
          : booth.id === "rumor"
            ? [t("guideRumor1"), t("guideRumor2"), t("guideRumor3")]
            : booth.id === "roulette"
              ? [t("guideRoulette1"), t("guideRoulette2"), t("guideRoulette3")]
              : booth.id === "updown"
                ? [t("guideUpdown1"), t("guideUpdown2"), t("guideUpdown3")]
                : booth.id === "local"
                  ? [t("guideGeo1"), t("guideGeo2"), t("guideGeo3")]
                  : booth.id === "marble"
                    ? [t("guideMarble1"), t("guideMarble2"), t("guideMarble3")]
                    : booth.id === "auction"
                      ? [t("guideAuction1"), t("guideAuction2"), t("guideAuction3")]
                      : [t("guideMachine1"), t("guideMachine2"), t("guideMachine3")];

  // 페이지를 옮기면 열려 있던 창이 새 화면을 덮지 않게 모두 닫는다.
  useEffect(() => {
    setMenuOpen(false);
    setGuideOpen(false);
    setLogOpen(false);
  }, [path]);

  useEffect(() => {
    if (shouldAutoPlayIntro()) setIntroOn(true);
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("guide") === "1") setGuideOpen(true);
  }, []);

  useEffect(() => {
    if (!menuOpen && !guideOpen && !logOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      setGuideOpen(false);
      setLogOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, guideOpen, logOpen]);

  async function sendFeedback() {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: feedback }),
    });
    const data = (await response.json()) as { message?: string };
    setFeedbackNote(feedbackText(locale, data.message || "") || t("feedbackUnknown"));
  }

  function replayIntro() {
    setGuideOpen(false);
    setMenuOpen(false);
    setIntroOn(true);
  }

  function toggleMenu() {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setDesktopOpen((value) => !value);
      return;
    }
    setMenuOpen((value) => !value);
  }

  const sidebar = (
    <aside className={`village-sidebar${menuOpen ? " is-open" : ""}`} aria-label={t("boothAria")}>
      <div className="village-sidebar-top">
        <Link className="village-brand" href="/">
          {t("siteName")}
        </Link>
        <button
          className="village-close"
          type="button"
          aria-label={t("close")}
          onClick={() => {
            setMenuOpen(false);
            setDesktopOpen(false);
          }}
        >
          X
        </button>
      </div>
      <nav className="village-booths">
        {BOOTHS.map((item) => (
          <Link key={item.id} className={booth.id === item.id ? "on" : ""} href={item.href}>
            <strong>{boothName(locale, item.id, item.name)}</strong>
            <span>{boothSummary(locale, item.id, item.summary)}</span>
          </Link>
        ))}
      </nav>
      <button className="village-log-btn" type="button" onClick={() => setLogOpen(true)}>
        {t("logTitle")}
      </button>
      <div className="village-sidebar-foot">
        <LanguageSwitcher />
        <button className="guide-btn" type="button" onClick={() => setGuideOpen(true)}>
          {t("guideOpen")}
        </button>
        <a href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
          {t("sourceLine")}
        </a>
      </div>
    </aside>
  );

  return (
    <div className={`village-shell${desktopOpen ? "" : " is-collapsed"}`}>
      <header className="village-top">
        <button className="village-menu" type="button" aria-label={t("menuOpen")} aria-expanded={menuOpen || desktopOpen} onClick={toggleMenu}>
          ≡
        </button>
        <Link className="village-brand" href="/">
          {t("siteName")}
        </Link>
        <span className="village-current">{boothName(locale, booth.id, booth.name)}</span>
        <div className="village-top-actions">
          <LanguageSwitcher />
          <button className="village-top-guide" type="button" onClick={() => setGuideOpen(true)}>
            <span className="guide-full">{t("guideOpen")}</span>
            <span className="guide-short">{t("guideShort")}</span>
          </button>
          <a className="village-top-source" href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
            {t("sourceLine")}
          </a>
        </div>
        <div className="village-subbar">
          <nav className="village-tabs" aria-label={t("boothAria")}>
            {BOOTHS.map((item) => (
              <Link key={item.id} className={booth.id === item.id ? "on" : ""} href={item.href}>
                {boothName(locale, item.id, item.name)}
              </Link>
            ))}
          </nav>
          <a href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
            {t("sourceLine")}
          </a>
        </div>
      </header>
      {menuOpen ? <button className="village-backdrop" type="button" aria-label={t("close")} onClick={() => setMenuOpen(false)} /> : null}
      {sidebar}
      <div className="village-main">
        <div className="village-pane" data-move={trail.move}>
          {children}
        </div>
        <p className="village-source">
          <a href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
            {t("sourceLine")}
          </a>
        </p>
      </div>

      {guideModal.mounted ? (
        <div className={`overlay guide-overlay${guideModal.leaving ? " is-leaving" : ""}`} onClick={() => setGuideOpen(false)}>
          <article className="guide-card guide-modal modal-panel" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <h2>{t("guideTitle")}</h2>
              <button className="modal-x" type="button" aria-label={t("close")} onClick={() => setGuideOpen(false)}>
                X
              </button>
            </div>
            <div className="modal-body">
              <div className="guide-note">
                {lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <label className="feedback-label">
                {t("feedbackLabel")}
                <textarea maxLength={300} value={feedback} onChange={(event) => setFeedback(event.target.value)} />
              </label>
              <button className="primary-btn send" type="button" onClick={sendFeedback}>
                {t("feedbackSend")}
              </button>
              {feedbackNote ? <p className="feedback-note">{feedbackNote}</p> : null}
              <div className="guide-actions">
                <a className="soft-btn" href={kakaoOpenChatUrl()} target="_blank" rel="noopener noreferrer">
                  {t("kakaoChat")}
                </a>
                <button className="soft-btn intro-replay" type="button" onClick={replayIntro}>
                  {t("introReplay")}
                </button>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      {logModal.mounted ? (
        <div className={`overlay${logModal.leaving ? " is-leaving" : ""}`} onClick={() => setLogOpen(false)}>
          <article className="guide-card log-modal modal-panel" onClick={(event) => event.stopPropagation()}>
            <VillageLogList onClose={() => setLogOpen(false)} />
          </article>
        </div>
      ) : null}

      {introOn ? <VillageIntroOverlay onDone={closeIntro} /> : null}
    </div>
  );
}
