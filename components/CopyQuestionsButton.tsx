"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";

function copyWithFallback(text: string) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.focus();
  area.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(area);
  return ok;
}

/** 복사에 성공하면 true. 클립보드 권한이 없는 브라우저에서도 되도록 두 방법을 차례로 쓴다. */
export async function copyText(text: string): Promise<boolean> {
  if (copyWithFallback(text)) return true;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function CopyQuestionsButton({ questions }: { questions: string[] }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  function copyQuestions() {
    const text = questions.map((item, index) => `${index + 1}. ${item}`).join("\n");
    void copyText(text).then(setCopied);
  }

  return (
    <button className="home-copy-btn" type="button" onClick={copyQuestions}>
      {copied ? t("copyQuestionsDone") : t("copyQuestions")}
    </button>
  );
}
