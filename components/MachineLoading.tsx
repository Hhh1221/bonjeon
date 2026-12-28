"use client";

import { useLocale } from "@/components/LocaleProvider";

export function MachineLoading() {
  const { t } = useLocale();
  return (
    <main className="arcade">
      <div className="cabinet">
        <div className="lightbox">
          <p className="machine-title">{t("boothMachine")}</p>
        </div>
        <div className="paper-tabs" />
        <div className="glass">
          <div className="glass-loading" role="status" aria-live="polite">
            <span>{t("switching")}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
