"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocale } from "@/components/LocaleProvider";
import { shouldAutoPlayIntro, VillageIntroOverlay } from "@/components/VillageIntroOverlay";
import { VillageLogList } from "@/components/VillageLogList";
import { useModalPresence } from "@/components/modalPresence";
import { BOOTHS, boothForPath } from "@/lib/booths";
import { feedbackText, type MessageKey } from "@/lib/i18n";
import { boothSummary } from "@/lib/uiCopy";
import { genrankHomeUrl, kakaoOpenChatUrl } from "@/lib/urls";

const TAB_KEY: Record<string, MessageKey> = {
  local: "tabLocal",
  marble: "tabMarble",
  auction: "tabAuction",
  claw: "tabClaw",
  bonjeon: "tabBonjeon",
};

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
  const [desktopNav, setDesktopNav] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const menuModal = useModalPresence(menuOpen);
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

  useEffect(() => {
    setPortalReady(true);
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktopNav(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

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
    <aside
      className={`village-sidebar${menuOpen ? " is-open" : ""}${menuModal.leaving ? " is-leaving" : ""}${desktopOpen ? "" : " is-collapsed"}`}
      aria-label={t("boothAria")}
    >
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
            <strong>{t(TAB_KEY[item.id] || "tabLocal")}</strong>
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

  const drawer =
    portalReady && (menuModal.mounted || desktopOpen || !desktopOpen)
      ? createPortal(
          <>
            {menuModal.mounted ? (
              <button
                className={`village-backdrop${menuModal.leaving ? " is-leaving" : ""}`}
                type="button"
                aria-label={t("close")}
                onClick={() => setMenuOpen(false)}
              />
            ) : null}
            {sidebar}
          </>,
          document.body,
        )
      : null;

  return (
    <div className={`village-shell${desktopOpen ? "" : " is-collapsed"}`}>
      <header className="village-top">
        <button className="village-menu" type="button" aria-label={t("menuOpen")} aria-expanded={desktopNav ? desktopOpen : menuOpen} onClick={toggleMenu}>
          ≡
        </button>
        <Link className="village-brand" href="/">
          {t("siteName")}
        </Link>
        <div className="village-top-actions">
          <button className="village-top-log" type="button" onClick={() => setLogOpen(true)}>
            {t("logTitle")}
          </button>
          <LanguageSwitcher />
          <button className="village-top-guide" type="button" onClick={() => setGuideOpen(true)}>
            <span className="guide-full">{t("guideOpen")}</span>
            <span className="guide-short">{t("guideShort")}</span>
          </button>
        </div>
      </header>
      {drawer}
      <div className="village-main">
        <div className="village-pane" data-move={trail.move}>
          {children}
        </div>
        <div className="village-source">
          <p>{t("publicDataNotice")}</p>
          <a href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
            {t("sourceLine")}
          </a>
        </div>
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
