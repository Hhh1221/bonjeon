"use client";

import { useLocale } from "@/components/LocaleProvider";
import type { MessageKey } from "@/lib/i18n";

export function UiText({ k, vars }: { k: MessageKey; vars?: Record<string, string | number> }) {
  const { t } = useLocale();
  return <>{t(k, vars)}</>;
}
