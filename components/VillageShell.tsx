"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocale } from "@/components/LocaleProvider";
import { VillageLogList } from "@/components/VillageLogList";
import { useModalPresence } from "@/components/modalPresence";
import { BOOTHS, boothForPath } from "@/lib/booths";
import { feedbackText } from "@/lib/i18n";
import { genrankHomeUrl, kakaoOpenChatUrl } from "@/lib/urls";

export function VillageShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const booth = boothForPath(path);
  const { locale, t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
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
        : [t("guideMachine1"), t("guideMachine2"), t("guideMachine3")];

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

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

  const sidebar = (
    <aside className={`village-sidebar${menuOpen ? " is-open" : ""}`} aria-label={t("boothAria")}>
      <div className="village-sidebar-top">
        <Link className="village-brand" href="/">
          {t("siteName")}
        </Link>
        <button className="village-close" type="button" aria-label={t("close")} onClick={() => setMenuOpen(false)}>
          X
        </button>
      </div>
      <nav className="village-booths">
        {BOOTHS.map((item) => (
          <Link key={item.id} className={booth.id === item.id ? "on" : ""} href={item.href}>
            <strong>{item.name}</strong>
            <span>{item.summary}</span>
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
    <div className="village-shell">
      <header className="village-top">
        <button className="village-menu" type="button" aria-label={t("menuOpen")} onClick={() => setMenuOpen(true)}>
          ≡
        </button>
        <Link className="village-brand" href="/">
          {t("siteName")}
        </Link>
        <span className="village-current">{booth.name}</span>
      </header>
      {menuOpen ? <button className="village-backdrop" type="button" aria-label={t("close")} onClick={() => setMenuOpen(false)} /> : null}
      {sidebar}
      <div className="village-main">
        {children}
        <p className="village-source">
          <a href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
            {t("sourceLine")}
          </a>
        </p>
      </div>

      {guideModal.mounted ? (
        <div className={`overlay guide-overlay${guideModal.leaving ? " is-leaving" : ""}`} onClick={() => setGuideOpen(false)}>
          <article className="guide-card guide-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-x" type="button" aria-label={t("close")} onClick={() => setGuideOpen(false)}>
              X
            </button>
            <h2>{t("guideTitle")}</h2>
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
            </div>
          </article>
        </div>
      ) : null}

      {logModal.mounted ? (
        <div className={`overlay${logModal.leaving ? " is-leaving" : ""}`} onClick={() => setLogOpen(false)}>
          <article className="guide-card" onClick={(event) => event.stopPropagation()}>
            <button className="modal-x" type="button" aria-label={t("close")} onClick={() => setLogOpen(false)}>
              X
            </button>
            <h2>{t("logTitle")}</h2>
            <VillageLogList />
            <button className="text-close" type="button" onClick={() => setLogOpen(false)}>
              {t("close")}
            </button>
          </article>
        </div>
      ) : null}
    </div>
  );
}
