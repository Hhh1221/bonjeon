"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "@/components/LocaleProvider";

export type DataStatus = "empty" | "slow" | "error";

export function useSlowFlag(active: boolean, ms = 2500) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) {
      setSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setSlow(true), ms);
    return () => window.clearTimeout(timer);
  }, [active, ms]);
  return slow;
}

export function DataStatusNotice({
  status,
  message,
  onRetry,
  children,
}: {
  status: DataStatus;
  message?: string;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  const { t } = useLocale();

  if (status === 'empty') {
    return (
      <div className="data-status data-status-empty" role="status">
        <p>{t("statusEmpty")}</p>
        {message ? <p className="data-status-detail">{message}</p> : null}
        {children ? <div className="next-actions">{children}</div> : null}
      </div>
    );
  }

  if (status === 'slow') {
    return (
      <div className="data-status data-status-slow" role="status" aria-live="polite">
        <p>{t("statusSlow")}</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="data-status data-status-error" role="alert">
        <p>{message || t("statusError")}</p>
        <button
          className="retry-btn"
          type="button"
          onClick={() => {
            if (onRetry) onRetry();
            else window.location.reload();
          }}
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  return null;
}
