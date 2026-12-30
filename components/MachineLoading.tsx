"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";

export function MachineLoading() {
  const { t } = useLocale();
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), 10000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="arcade booth-wait">
      <div className="cabinet">
        <div className="lightbox">
          <p className="machine-title">{t("boothMachine")}</p>
        </div>
        <div className="paper-tabs" />
        <div className="glass">
          <div className={`glass-loading${timedOut ? " is-timeout" : ""}`} role="status" aria-live="polite">
            {timedOut ? (
              <div className="switch-timeout">
                <p>{t("switchTimeout")}</p>
                <button className="retry-btn" type="button" onClick={() => window.location.reload()}>
                  {t("retry")}
                </button>
                <button className="retry-btn" type="button" onClick={() => router.back()}>
                  {t("switchBack")}
                </button>
              </div>
            ) : (
              <span>{t("switching")}</span>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
