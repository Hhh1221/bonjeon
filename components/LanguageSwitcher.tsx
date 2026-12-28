"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LOCALE_OPTIONS, type Locale } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const current = LOCALE_OPTIONS.find((item) => item.code === locale) || LOCALE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(next: Locale) {
    setLocale(next);
    setOpen(false);
  }

  return (
    <div className="lang-switch" ref={rootRef}>
      <button
        className="lang-btn"
        type="button"
        aria-label={t("langAria")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="lang-code">{current.short}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open ? (
        <ul className="lang-menu" id={menuId} role="listbox" aria-label={t("langAria")}>
          {LOCALE_OPTIONS.map((item) => (
            <li key={item.code} role="none">
              <button
                className={`lang-option${item.code === locale ? " on" : ""}`}
                type="button"
                role="option"
                aria-selected={item.code === locale}
                onClick={() => choose(item.code)}
              >
                <span>{item.nativeName}</span>
                <span className="lang-option-code">{item.short}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
