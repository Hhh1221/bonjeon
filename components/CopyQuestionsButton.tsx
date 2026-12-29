"use client";

import { useState } from "react";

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

export function CopyQuestionsButton({ questions }: { questions: string[] }) {
  const [copied, setCopied] = useState(false);

  function copyQuestions() {
    const text = questions.map((item, index) => `${index + 1}. ${item}`).join("\n");
    if (copyWithFallback(text)) {
      setCopied(true);
      return;
    }
    void navigator.clipboard.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  }

  return (
    <button className="home-copy-btn" type="button" onClick={copyQuestions}>
      {copied ? "질문지를 복사했습니다" : "본사 상담 질문 5개 복사"}
    </button>
  );
}
