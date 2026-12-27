"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocale } from "@/components/LocaleProvider";
import { GENRANK_LINK, genrankApiDocsUrl, genrankHomeUrl, ftcViewerUrl } from "@/lib/urls";

export function SiteHeader() {
  const { t } = useLocale();
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link className="brand" href="/">
          <Scale className="brand-mark" size={18} strokeWidth={1.6} color="#1F4D3E" />
          <span className="brand-name">{t("siteName")}</span>
        </Link>
        <div className="header-meta">
          <span className="pill-label">{t("weeklyUpdate")}</span>
          <a className="source-link" href={genrankHomeUrl()} {...GENRANK_LINK}>
            {t("sourceLine")}
          </a>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          <a href={genrankHomeUrl()} {...GENRANK_LINK}>
            {t("sourceLine")}
          </a>
          {" · "}
          <a href={ftcViewerUrl()} rel="noopener noreferrer" target="_blank">
            {t("ftcDoc")}
          </a>
        </p>
        <p className="muted">{t("footerDisclaimer")}</p>
        <p className="muted">
          {t("apiDocs")}{" "}
          <a href={genrankApiDocsUrl()} {...GENRANK_LINK}>
            genrank.com/api/v2/docs.md
          </a>
        </p>
      </div>
    </footer>
  );
}
