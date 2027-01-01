"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { lineLabel, manWon, pickIndex, updownLine, type GameBrand, type GamePayload } from "@/lib/games";
import { bonjeonPath } from "@/lib/urls";

const COMBO_KEY = "rankvillage:updown-combo";

function questionOf(brand: GameBrand) {
  const line = updownLine(brand.startupThousand);
  return {
    line,
    text: `${brand.categoryName} AI ${brand.rank}위 ${brand.name} — 공정위 실제 창업비는 ${lineLabel(line)}보다 비쌀까요, 쌀까요?`,
    higher: brand.startupThousand > line,
  };
}

export function UpdownBoard({ data, note }: { data: GamePayload | null; note: string }) {
  const brands = data?.brands || [];
  const first = brands.length ? brands[pickIndex(data?.weekStart || "week", brands.length)] : null;
  const [brand, setBrand] = useState<GameBrand | null>(first);
  const [picked, setPicked] = useState<"higher" | "lower" | null>(null);
  const [combo, setCombo] = useState(0);
  const question = useMemo(() => (brand ? questionOf(brand) : null), [brand]);

  useEffect(() => {
    const stored = Number(window.sessionStorage.getItem(COMBO_KEY) || "0");
    if (Number.isFinite(stored) && stored > 0) setCombo(stored);
  }, []);

  function choose(answer: "higher" | "lower") {
    if (!question || picked) return;
    const correct = (answer === "higher") === question.higher;
    const next = correct ? combo + 1 : 0;
    setPicked(answer);
    setCombo(next);
    window.sessionStorage.setItem(COMBO_KEY, String(next));
  }

  function nextBrand() {
    if (!brands.length || !brand) return;
    const pool = brands.filter((item) => item.id !== brand.id || item.categoryKey !== brand.categoryKey);
    const next = pool[Math.floor(Math.random() * pool.length)] || brand;
    setBrand(next);
    setPicked(null);
  }

  const correct = picked != null && question != null && (picked === "higher") === question.higher;

  return (
    <main className="bonjeon-page rumor-page game-page">
      <h1>창업비 업다운</h1>
      <p className="rumor-sub">AI가 많이 부른 브랜드의 공정위 창업비가 기준보다 비싼지 싼지 맞힙니다. 출처: GenRank.com</p>
      <p className="vs-badge">연속 정답 {combo}</p>
      {note || !data || !brand || !question ? (
        <div className="rumor-section empty-note">
          <p>{note || "이번 주 순위와 공정위 공시를 맞춘 브랜드가 없습니다."}</p>
          <Link className="soft-btn" href="/bonjeon">
            창업 본전으로 돌아가기
          </Link>
        </div>
      ) : (
        <>
          <section className="rumor-section">
            <h2>
              {question.text}
              <GenrankOut href={brand.genrankUrl} label={`${brand.name} GenRank.com 페이지`} />
            </h2>
            <div className="updown-picks">
              <button className={`vs-card${picked === "higher" ? " is-picked" : ""}${picked && question.higher ? " is-correct" : ""}${picked === "higher" && !correct ? " is-wrong" : ""}`} type="button" onClick={() => choose("higher")}>
                더 비싸다
              </button>
              <button className={`vs-card${picked === "lower" ? " is-picked" : ""}${picked && !question.higher ? " is-correct" : ""}${picked === "lower" && !correct ? " is-wrong" : ""}`} type="button" onClick={() => choose("lower")}>
                더 싸다
              </button>
            </div>
          </section>
          {picked ? (
            <section className="rumor-section">
              <p className={`vs-result${correct ? " is-correct" : " is-wrong"}`}>{correct ? "정답" : "오답"}</p>
              <p>
                {brand.name} 공정위 {brand.year}년 창업비 {manWon(brand.startupThousand)}
                <GenrankOut href={brand.genrankUrl} label={`${brand.name} GenRank.com 페이지`} />
              </p>
              <p>예상 본전 약 {Math.round(brand.months)}개월 · 남는 비율 15% 기준</p>
              <p>폐점·명의변경 비율 {(brand.exitRate * 100).toFixed(1)}%</p>
              <p className="rumor-meta">{data.editionLabel}</p>
              <div className="next-actions">
                <button className="primary-btn" type="button" onClick={nextBrand}>
                  다음 브랜드
                </button>
                <Link className="soft-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
                  창업 본전에서 자세히 계산하기 &gt;
                </Link>
                <Link className="soft-btn" href="/gap">
                  AI 1위의 배신에서 실제 폐점·본전 격차 보기 &gt;
                </Link>
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
