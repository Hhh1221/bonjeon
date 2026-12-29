"use client";

import { useMemo, useState } from "react";
import { GenrankOut } from "@/components/GenrankOut";
import type { CatalogCategory } from "@/lib/categories";
import { saveVillageLog } from "@/lib/villageLog";
import type { VsBrandCard, VsRound } from "@/lib/vs";
import { GENRANK_LINK } from "@/lib/urls";
import { rankDeltaLabel } from "@/lib/villageLog";

function mentionText(brand: VsBrandCard) {
  if (brand.mentionTotal == null || brand.mentionHit == null) return "언급 기록 없음";
  return `언급한 AI ${brand.mentionTotal}개 중 ${brand.mentionHit}곳`;
}

function sharePath(round: VsRound) {
  const params = new URLSearchParams({
    category: round.categoryKey,
    left: round.left.id,
    right: round.right.id,
    ask: round.ask,
  });
  return `/vs?${params.toString()}`;
}

export function VsBoard({ initial, catalog }: { initial: VsRound; catalog: CatalogCategory[] }) {
  const [round, setRound] = useState(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const categories = catalog.length ? catalog : initial.catalog;

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return sharePath(round);
    return `${window.location.origin}${sharePath(round)}`;
  }, [round]);

  function remember(brand: VsBrandCard) {
    saveVillageLog({
      category: round.categoryKey,
      brandId: brand.id,
      brandName: brand.name,
      savedRank: brand.rank,
      savedEdition: round.weekStart,
      source: "vs",
      savedAt: new Date().toISOString(),
    });
  }

  function choose(brand: VsBrandCard) {
    if (picked) return;
    setPicked(brand.id);
    remember(round.left);
    remember(round.right);
  }

  async function loadRound(category: string, seed: string) {
    setNote("");
    setPicked(null);
    setCopied(false);
    const response = await fetch(`/api/vs-round?category=${encodeURIComponent(category)}&seed=${encodeURIComponent(seed)}`);
    const data = (await response.json()) as VsRound & { ok?: boolean; message?: string };
    if (!response.ok || data.ok === false) {
      setNote(data.message || "다음 문제를 열지 못했습니다. 다시 시도해 주세요.");
      return;
    }
    setRound({ ...data, catalog: categories });
  }

  async function copyShare() {
    const text = `이 두 곳 중 어디가 더 높을까? 확인해보기 ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const answered = Boolean(picked);
  const correct = picked != null && round.winnerId != null && picked === round.winnerId;

  return (
    <main className="vs-page">
      <p className="vs-kicker">
        {round.categoryName}
        <GenrankOut href={round.categoryUrl} label={`${round.categoryName} GenRank.com 카테고리`} /> · {round.editionLabel} 에디션 · 출처: GenRank.com
      </p>
      <h1>{round.question}</h1>
      <div className="vs-picks">
        {[round.left, round.right].map((brand) => (
          <button
            key={brand.id}
            className={`vs-card${picked === brand.id ? " is-picked" : ""}${answered && round.winnerId === brand.id ? " is-answer" : ""}`}
            type="button"
            onClick={() => choose(brand)}
          >
            <strong>{brand.name}</strong>
            {answered ? (
              <span>
                {brand.rank}위 · {mentionText(brand)} · 지난주 대비 {rankDeltaLabel(brand.previousRank, brand.rank)}
              </span>
            ) : (
              <span>이 브랜드 고르기</span>
            )}
          </button>
        ))}
      </div>

      {answered ? (
        <section className="vs-reveal">
          <p>{correct ? "맞았습니다." : round.winnerId ? "아쉽습니다. 실제 기록은 아래와 같습니다." : "이번 기록에서는 두 브랜드를 가르기 어렵습니다."}</p>
          {[round.left, round.right].map((brand) => (
            <article key={`reveal-${brand.id}`}>
              <h2>
                <a href={brand.genrankUrl} {...GENRANK_LINK}>
                  {brand.name}
                </a>
                <GenrankOut href={brand.genrankUrl} label={`${brand.name} GenRank.com 페이지`} />
              </h2>
              <p>
                이번 주 {brand.rank}위 · {mentionText(brand)} · 지난주 {brand.previousRank == null ? "기록 없음" : `${brand.previousRank}위`} · 지난주 대비{" "}
                {rankDeltaLabel(brand.previousRank, brand.rank)}
              </p>
              <p>인용 출처: {brand.citations.length ? brand.citations.join(", ") : round.citations.join(", ") || "이번 주 인용 출처가 없습니다"}</p>
            </article>
          ))}
          <div className="vs-actions">
            <button className="home-copy-btn" type="button" onClick={() => void copyShare()}>
              {copied ? "링크를 복사했습니다" : "이 두 곳 중 어디가 더 높을까? 확인해보기"}
            </button>
            <button className="home-copy-btn" type="button" onClick={() => void loadRound(round.categoryKey, `${Date.now()}`)}>
              다음 문제
            </button>
          </div>
        </section>
      ) : null}

      <div className="vs-toolbar">
        <label>
          카테고리
          <select
            value={round.categoryKey}
            onChange={(event) => {
              void loadRound(event.target.value, `${event.target.value}:${Date.now()}`);
            }}
          >
            {categories.map((item) => (
              <option key={item.key} value={item.key}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="home-copy-btn"
          type="button"
          onClick={() => {
            const next = categories[Math.floor(Math.random() * categories.length)];
            if (next) void loadRound(next.key, `${next.key}:${Date.now()}`);
          }}
        >
          랜덤 카테고리
        </button>
      </div>
      {note ? <p>{note}</p> : null}
      <p className="fine">
        인용 출처: {round.citations.length ? round.citations.join(", ") : "이번 주 인용 기록이 없습니다."} ·{" "}
        <a href={round.categoryUrl} {...GENRANK_LINK}>
          GenRank.com 원문
        </a>
        <GenrankOut href={round.categoryUrl} label={`${round.categoryName} GenRank.com 카테고리`} /> · 출처: GenRank.com
      </p>
    </main>
  );
}
