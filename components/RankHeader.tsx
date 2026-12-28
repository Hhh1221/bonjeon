"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocale } from "@/components/LocaleProvider";
import { useModalPresence } from "@/components/modalPresence";
import { feedbackText } from "@/lib/i18n";
import { genrankHomeUrl, kakaoOpenChatUrl } from "@/lib/urls";

export function RankHeader() {
  const path = usePathname();
  const onBonjeon = path.startsWith("/bonjeon");
  const { locale, t } = useLocale();
  const [guideOpen, setGuideOpen] = useState(false);
  const guideModal = useModalPresence(guideOpen);
  const [feedback, setFeedback] = useState("");
  const [feedbackNote, setFeedbackNote] = useState("");
  const lines = onBonjeon
    ? [t("guideBonjeon1"), t("guideBonjeon2"), t("guideBonjeon3")]
    : [t("guideMachine1"), t("guideMachine2"), t("guideMachine3")];

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("guide") === "1") setGuideOpen(true);
  }, []);

  useEffect(() => {
    if (!guideOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGuideOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [guideOpen]);

  async function sendFeedback() {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: feedback }),
    });
    const data = (await response.json()) as { message?: string };
    setFeedbackNote(feedbackText(locale, data.message || "") || t("feedbackUnknown"));
  }

  return (
    <>
      <header className="rank-header">
        <div className="rank-header-inner">
          <p className="rank-name">{t("siteName")}</p>
          <nav className="booth-switch" aria-label={t("boothAria")}>
            <Link className={onBonjeon ? "" : "on"} href="/">
              {t("boothMachine")}
            </Link>
            <Link className={onBonjeon ? "on" : ""} href="/bonjeon">
              {t("boothBonjeon")}
            </Link>
          </nav>
          <div className="rank-side">
            <LanguageSwitcher />
            <button className="guide-btn" type="button" onClick={() => setGuideOpen(true)}>
              {t("guideOpen")}
            </button>
            <a href={genrankHomeUrl()} target="_blank" rel="noopener noreferrer">
              {t("sourceLine")}
            </a>
          </div>
        </div>
      </header>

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
    </>
  );
}
