"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { BUDGETS, budgetLine, manWon, type GameBrand, type GamePayload } from "@/lib/games";
import { bonjeonPath } from "@/lib/urls";

const SPIN_MS = 1200;

function Receipt({ brand, budget, edition }: { brand: GameBrand; budget: number; edition: string }) {
  return (
    <article className="receipt-card">
      <p className="receipt-kicker">창업 영수증</p>
      <h2>{brand.name}</h2>
      <p>
        {brand.categoryName} · AI {brand.rank}위 · {edition}
        <GenrankOut href={brand.genrankUrl} label={`${brand.name} GenRank.com 페이지`} />
      </p>
      <dl>
        <div>
          <dt>공정위 {brand.year}년 창업비</dt>
          <dd>{manWon(brand.startupThousand)}</dd>
        </div>
        <div>
          <dt>내 예산</dt>
          <dd>{BUDGETS.find((item) => item.thousand === budget)?.label}</dd>
        </div>
      </dl>
      <p className="receipt-budget">{budgetLine(brand.startupThousand, budget)}</p>
      <p>예상 본전 약 {Math.round(brand.months)}개월 · 남는 비율 15% 기준</p>
      <p>
        폐점·명의변경 비율 {(brand.exitRate * 100).toFixed(1)}% · 폐점 {brand.closed.toLocaleString("ko-KR")}곳 · 명의변경{" "}
        {brand.nameChanged.toLocaleString("ko-KR")}곳
      </p>
      <p className="rumor-meta">창업비는 공정위 공시 기본 금액이며 월세와 권리금은 빠져 있습니다.</p>
    </article>
  );
}

export function RouletteBoard({ data, note }: { data: GamePayload | null; note: string }) {
  const brands = data?.brands || [];
  const [budget, setBudget] = useState<(typeof BUDGETS)[number]["thousand"]>(100_000);
  const [brand, setBrand] = useState<GameBrand | null>(brands[0] || null);
  const [spun, setSpun] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reel, setReel] = useState({ category: brands[0]?.categoryName || "", name: brands[0]?.name || "" });
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function spin() {
    if (!brands.length || spinning) return;
    const next = brands[Math.floor(Math.random() * brands.length)];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSpun(true);
    if (reduce) {
      setBrand(next);
      setReel({ category: next.categoryName, name: next.name });
      return;
    }
    setSpinning(true);
    const started = Date.now();
    const tick = () => {
      const flash = brands[Math.floor(Math.random() * brands.length)];
      setReel({ category: flash.categoryName, name: flash.name });
      if (Date.now() - started < SPIN_MS) {
        timer.current = window.setTimeout(tick, 70);
        return;
      }
      setBrand(next);
      setReel({ category: next.categoryName, name: next.name });
      setSpinning(false);
    };
    tick();
  }

  return (
    <main className="bonjeon-page rumor-page game-page">
      <h1>내 예산 룰렛</h1>
      <p className="rumor-sub">예산을 고르고 룰렛을 돌리면, 이번 주 AI 순위와 공정위 공시가 맞는 브랜드의 창업 영수증이 나옵니다.</p>
      {note || !data || !brand ? (
        <div className="rumor-section empty-note">
          <p>{note || "이번 주 순위와 공정위 공시를 맞춘 브랜드가 없습니다."}</p>
          <Link className="soft-btn" href="/bonjeon">
            창업 본전으로 돌아가기
          </Link>
        </div>
      ) : (
        <>
          <div className="budget-row" role="group" aria-label="내 예산">
            {BUDGETS.map((item) => (
              <button
                key={item.thousand}
                className={`rumor-tab${budget === item.thousand ? " on" : ""}`}
                type="button"
                aria-pressed={budget === item.thousand}
                onClick={() => setBudget(item.thousand)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className={`slot-window${spinning ? " is-spinning" : ""}`} aria-live="polite">
            <p>{reel.category}</p>
            <strong>{reel.name}</strong>
          </div>
          <button className="primary-btn" type="button" onClick={spin} disabled={spinning}>
            {spinning ? "룰렛이 멈추는 중" : spun ? "다시 돌리기" : "룰렛 돌리기"}
          </button>
          {spinning ? null : <Receipt brand={brand} budget={budget} edition={data.editionLabel} />}
          {spinning ? null : (
            <div className="next-actions">
              <Link className="primary-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
                창업 본전에서 자세히 계산하기 &gt;
              </Link>
              <Link className="soft-btn" href="/updown">
                창업비 업다운으로 가격 감각 시험하기 &gt;
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
