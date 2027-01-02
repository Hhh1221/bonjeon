"use client";

import { useLocale } from "@/components/LocaleProvider";

export function TourPhotoCredit() {
  const { t } = useLocale();
  return <p className="tour-photo-credit">{t("tourPhotoCredit")}</p>;
}
