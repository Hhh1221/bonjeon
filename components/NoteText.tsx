"use client";

import { useLocale } from "@/components/LocaleProvider";
import { noteText } from "@/lib/uiCopy";

export function NoteText({ message }: { message: string }) {
  const { locale } = useLocale();
  return <>{noteText(locale, message)}</>;
}
