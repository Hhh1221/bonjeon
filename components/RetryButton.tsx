"use client";

import { useLocale } from "@/components/LocaleProvider";

export function RetryButton() {
  const { t } = useLocale();
  return (
    <button className="retry-btn" type="button" onClick={() => window.location.reload()}>
      {t("retry")}
    </button>
  );
}
