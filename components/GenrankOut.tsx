"use client";

import { useLocale } from "@/components/LocaleProvider";
import { GENRANK_LINK } from "@/lib/urls";

/** 데이터 옆 GenRank.com 링크. 한 줄에 여러 번 나오면 두 번째부터 short를 써서 줄이 길어지지 않게 한다. */
export function GenrankOut({ href, label, short = false }: { href: string; label: string; short?: boolean }) {
  const { t } = useLocale();
  const text = `${short ? "GenRank" : t("grRecord")} ↗`;
  return (
    <a className="gr-out" href={href} {...GENRANK_LINK} aria-label={`${text} ${label}`} title={label}>
      {text}
    </a>
  );
}
