"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import type { BonjeonBrand } from "@/lib/bonjeonCalc";
import type { CatalogCategory } from "@/lib/categories";
import { discoverySentence, findPaybackReversal } from "@/lib/discovery";
import { saveVillageLog } from "@/lib/villageLog";
import type { VsBrandCard, VsRound } from "@/lib/vs";
import { BONJEON_BUDGET_PATH, BONJEON_QUESTIONS_PATH, GENRANK_LINK } from "@/lib/urls";
import { rankDeltaLabel } from "@/lib/villageLog";

const STREAK_KEY = "rankvillage:vs-streak";
const ROUND_SIZE = 3;

interface RoundNote {
  ask: VsRound["ask"];
  correct: boolean;
  citations: string[];
  brandIds: string[];
}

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

function reasonLine(round: VsRound) {
  if (round.source) return `${round.source.fact} (${round.source.answer}, 답변 ${round.source.answers}개)`;
  const winner = round.winnerId === round.left.id ? round.left : round.winnerId === round.right.id ? round.right : null;
  if (!winner) return "이번 기록에서는 두 브랜드를 가르기 어렵습니다.";
  if (round.ask === "mentions") return `${winner.name} · ${mentionText(winner)}`;
  if (round.ask === "rise") return `${winner.name} · 지난주 대비 ${rankDeltaLabel(winner.previousRank, winner.rank)}`;
  return `${winner.name} · 이번 주 ${winner.rank}위`;
}

function citedDomains(brands: VsBrandCard[]) {
  return [...new Set(brands.flatMap((brand) => brand.citations).filter(Boolean))].slice(0, 4);
}

export function VsBoard({
  initial,
  catalog,
  bonjeonBrandsLater,
}: {
  initial: VsRound;
  catalog: CatalogCategory[];
  bonjeonBrandsLater: Promise<BonjeonBrand[]>;
}) {
  const [round, setRound] = useState(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const [streak, setStreak] = useState(0);
  const [questionNo, setQuestionNo] = useState(1);
  const [notes, setNotes] = useState<RoundNote[]>([]);
  const loadingRef = useRef(false);
  const [bonjeonBrands, setBonjeonBrands] = useState<BonjeonBrand[]>([]);
  const categories = catalog.length ? catalog : initial.catalog;

  useEffect(() => {
    const stored = Number(window.sessionStorage.getItem(STREAK_KEY) || "0");
    if (Number.isFinite(stored) && stored > 0) setStreak(stored);
  }, []);

  useEffect(() => {
    let active = true;
    bonjeonBrandsLater.then(
      (brands) => {
        if (active) setBonjeonBrands(brands);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [bonjeonBrandsLater]);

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

  /** 대결은 브랜드 id, 출처 문제는 도메인을 받는다. */
  function choose(choice: string) {
    if (picked || loadingRef.current) return;
    const shown = round.source ? [round.left] : [round.left, round.right];
    setPicked(choice);
    shown.forEach(remember);
    const correct = Boolean(round.winnerId && choice === round.winnerId);
    const next = correct ? streak + 1 : 0;
    setStreak(next);
    window.sessionStorage.setItem(STREAK_KEY, String(next));
    setNotes((prev) => [
      ...prev,
      {
        ask: round.ask,
        correct,
        citations: round.source ? [round.source.answer] : citedDomains(shown),
        brandIds: shown.map((brand) => brand.id),
      },
    ]);
  }

  /** 새 문제를 받은 뒤에만 번호와 답을 바꾼다. 실패하면 지금 문제와 기록을 그대로 둔다. */
  async function loadRound(category: string, seed: string, resetRound = false) {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setNote("");
    // 2번째 문제는 출처를 묻는다. 기록이 부족해 대결로 나왔으면 3번째에서 한 번 더 청한다.
    const askSource = !resetRound && !notes.some((item) => item.ask === "source");
    try {
      const response = await fetch(
        `/api/vs-round?category=${encodeURIComponent(category)}&seed=${encodeURIComponent(seed)}${askSource ? "&ask=source" : ""}`,
      );
      const data = (await response.json()) as VsRound & { ok?: boolean; message?: string };
      if (!response.ok || data.ok === false) {
        setNote(data.message || "다음 문제를 열지 못했습니다. 다시 시도해 주세요.");
        return;
      }
      setRound({ ...data, catalog: categories });
      setPicked(null);
      setCopied(false);
      if (resetRound) {
        setQuestionNo(1);
        setNotes([]);
      } else {
        setQuestionNo((value) => value + 1);
      }
    } catch {
      setNote("다음 문제를 열지 못했습니다. 다시 시도해 주세요.");
    } finally {
      loadingRef.current = false;
    }
  }

  async function goNext() {
    await loadRound(round.categoryKey, `${Date.now()}`, questionNo >= ROUND_SIZE);
  }

  const shareLabel = round.source ? "가장 많이 참고된 출처는 어디일까? 확인해보기" : "이 두 곳 중 어디가 더 높을까? 확인해보기";

  async function copyShare() {
    const text = `${shareLabel} ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const answered = Boolean(picked);
  const correct = picked != null && round.winnerId != null && picked === round.winnerId;
  const finished = answered && questionNo >= ROUND_SIZE && notes.length >= ROUND_SIZE;
  const score = notes.filter((item) => item.correct).length;
  const summaryCitations = [...new Set(notes.flatMap((item) => item.citations))].slice(0, 4);
  const seenIds = new Set(notes.flatMap((item) => item.brandIds));
  // 순위는 업종마다 따로 매겨지므로 같은 업종 안에서만 견준다.
  const categoryBrands = bonjeonBrands.filter((brand) => brand.categoryKey === round.categoryKey);
  const seenBrands = categoryBrands.filter((brand) => seenIds.has(brand.id));
  const discovery = discoverySentence(findPaybackReversal(seenBrands) ? seenBrands : categoryBrands);

  return (
    <main className="vs-page">
      <div className="vs-badges">
        <span className="vs-badge">{questionNo}/{ROUND_SIZE}</span>
        <span className="vs-badge">연속 정답 {streak}</span>
        <span className="vs-badge">
          {round.categoryName}
          <GenrankOut short href={round.categoryUrl} label={`${round.categoryName} GenRank.com 카테고리`} />
        </span>
      </div>
      <p className="vs-kicker">
        {round.source ? `최근 ${round.source.weeks}주 기록, 보기 중 비교` : `${round.editionLabel} 에디션`} · 출처: GenRank.com
      </p>
      <h1>{round.question}</h1>
      {round.source ? (
        <div className="vs-sources">
          {round.source.options.map((domain) => (
            <button
              key={domain}
              className={`vs-card${picked === domain ? " is-picked" : ""}${answered && round.winnerId === domain ? " is-answer" : ""}${answered && picked === domain ? (correct ? " is-correct" : " is-wrong") : ""}`}
              type="button"
              onClick={() => choose(domain)}
            >
              <strong>{domain}</strong>
              <span>{!answered ? "이 출처 고르기" : domain === round.winnerId ? "정답" : picked === domain ? "고른 출처" : "다른 보기"}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="vs-picks">
          {[round.left, round.right].map((brand, index) => (
            <div key={brand.id} className="vs-pick-wrap">
              {index === 1 ? <span className="vs-mark">VS</span> : null}
              <button
                className={`vs-card${picked === brand.id ? " is-picked" : ""}${answered && round.winnerId === brand.id ? " is-answer" : ""}${answered && picked === brand.id ? (correct ? " is-correct" : " is-wrong") : ""}`}
                type="button"
                onClick={() => choose(brand.id)}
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
            </div>
          ))}
        </div>
      )}

      {answered ? (
        <section className="vs-reveal">
          <p className={`vs-result${correct ? " is-correct" : " is-wrong"}`}>
            {correct ? "정답" : round.winnerId ? "오답" : "기록 확인"} · {reasonLine(round)}
          </p>
          {(round.source ? [] : [round.left, round.right]).map((brand) => (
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
              <p>AI가 참고한 출처: {brand.citations.length ? brand.citations.join(", ") : "이번에는 받은 기록이 없습니다"}</p>
            </article>
          ))}
          {finished ? (
            <section className="vs-summary">
              <h2>3문제 결과</h2>
              <p>3문제 중 {score}문제를 맞혔습니다.</p>
              {summaryCitations.length ? <p>확인한 인용 출처: {summaryCitations.join(", ")}</p> : null}
              {discovery ? <p className="discovery-line">{discovery}</p> : null}
              <div className="next-actions">
                <Link className="primary-btn" href={BONJEON_BUDGET_PATH}>
                  예산 맞춰 본전 계산하기 →
                </Link>
                <Link className="soft-btn" href={BONJEON_QUESTIONS_PATH}>
                  본사 상담 질문지 복사하러 가기 →
                </Link>
              </div>
            </section>
          ) : null}
          <div className="vs-actions">
            <button className="vs-next" type="button" onClick={() => void goNext()}>
              {finished ? "다시 3문제" : "다음 대결"}
            </button>
            <button className="home-copy-btn" type="button" onClick={() => void copyShare()}>
              {copied ? "링크를 복사했습니다" : shareLabel}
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
              void loadRound(event.target.value, `${event.target.value}:${Date.now()}`, true);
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
            if (next) void loadRound(next.key, `${next.key}:${Date.now()}`, true);
          }}
        >
          랜덤 카테고리
        </button>
      </div>
      {note ? (
        <div className="empty-note" role="status">
          <p>{note} 지금 문제와 연속 정답은 그대로 있습니다.</p>
          <button className="soft-btn" type="button" onClick={() => void loadRound("places-cafes", `places-cafes:${Date.now()}`, true)}>
            카페 대결로 돌아가기
          </button>
        </div>
      ) : null}
      <p className="fine">
        {round.citations.length && (!round.source || answered) ? `인용 출처: ${round.citations.join(", ")} · ` : ""}
        <a href={round.categoryUrl} {...GENRANK_LINK}>
          GenRank.com 원문
        </a>
        <GenrankOut href={round.categoryUrl} label={`${round.categoryName} GenRank.com 카테고리`} /> · 출처: GenRank.com
      </p>
    </main>
  );
}
