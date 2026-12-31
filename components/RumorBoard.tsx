"use client";

import { useState } from "react";
import Link from "next/link";
import { copyText } from "@/components/CopyQuestionsButton";
import { GenrankOut } from "@/components/GenrankOut";
import { useBoothPick, FTC_TABS } from "@/lib/boothPick";
import type { RumorPayload, RumorSources } from "@/lib/rumor";

const DEFAULT_KEY = "places-cafes";

const CHECKS = [
  {
    id: "blog",
    question: "네이버 블로그에 최근 6개월 안에 쓴 실제 방문·후기·정보 글이 쌓여 있다",
    missing: "최근 블로그 글",
    todo: ["네이버에서 '매장명 + 지역'을 검색해 최근 6개월 글이 몇 개인지 세기", "그 글에 메뉴 이름·가격·위치가 글자로 적혀 있는지 보기"],
  },
  {
    id: "place",
    question: "네이버 플레이스·지도·공식 안내 페이지에 메뉴·가격·조건이 텍스트로 정리돼 있다",
    missing: "글자로 된 공식 안내",
    todo: ["네이버 플레이스의 메뉴·가격·영업시간이 사진이 아니라 글자로 있는지 보기", "공식 안내 페이지의 가격·조건이 플레이스와 같은지 맞춰 보기"],
  },
  {
    id: "outside",
    question: "커뮤니티·유튜브·언론 등 외부 문서에서 브랜드명이 반복해서 언급되고 있다",
    missing: "외부 문서의 브랜드명 언급",
    todo: ["커뮤니티·유튜브·뉴스에서 브랜드명을 검색해 이름이 나오는 문서 적어 두기", "띄어쓰기·영문 등 브랜드명 표기가 여러 개인지 확인하기"],
  },
] as const;

type CheckId = (typeof CHECKS)[number]["id"];

function citedLine(id: CheckId, sources: RumorSources) {
  const count = (kind: string) => sources.kinds.find((item) => item.kind === kind)?.count || 0;
  if (id === "blog") return `블로그 인용 ${count("blog")}건`;
  if (id === "place") return `지도·목록형 사이트 인용 ${sources.directoryCount}건`;
  return `커뮤니티·SNS·영상·언론 인용 ${count("community") + count("social") + count("media")}건`;
}

export function RumorBoard({
  initial,
  initialNote,
  categories,
}: {
  initial: RumorPayload | null;
  initialNote: string;
  categories: Array<{ key: string; name: string }>;
}) {
  const incomplete = !initial || !initial.sources;
  const { data, pendingKey, failedKey, note, load, shownKey } = useBoothPick("/api/rumor", initial, initialNote, DEFAULT_KEY, incomplete);
  const [checked, setChecked] = useState<CheckId[]>([]);
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const sources = data?.sources || null;
  const missing = CHECKS.filter((item) => !checked.includes(item.id));
  const listed = missing.length ? missing : CHECKS;

  function toggle(id: CheckId) {
    setChecked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    setCopyState("idle");
  }

  async function copyChecklist() {
    const lines = [
      "[오늘 바로 확인할 출처 체크리스트]",
      ...listed.flatMap((item) => ["", item.missing, ...item.todo.map((todo) => `□ ${todo}`)]),
    ];
    if (data && sources) {
      const top = sources.domains.slice(0, 3).map((item) => `${item.domain} ${item.count}건`);
      lines.push("", `AI가 많이 인용한 곳 (${data.categoryName}, ${data.editionLabel}): ${top.join(", ")}`, `출처: GenRank.com ${data.categoryUrl}`);
    }
    setCopyState((await copyText(lines.join("\n"))) ? "done" : "failed");
  }

  return (
    <main className="bonjeon-page rumor-page">
      <h1>AI가 믿은 소문 출처</h1>
      <div className="rumor-picker">
        <div className="rumor-tabs">
          {FTC_TABS.map((item) => (
            <button
              key={item.key}
              className={`rumor-tab${shownKey === item.key ? " on" : ""}`}
              type="button"
              aria-pressed={shownKey === item.key}
              onClick={() => void load(item.key)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <label>
          전체 업종
          <select value={shownKey} onChange={(event) => void load(event.target.value)}>
            {categories.map((item) => (
              <option key={item.key} value={item.key}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {note ? (
        <div className="rumor-section empty-note" role="status">
          <p>
            {note}
            {data ? ` 지금은 ${data.categoryName} 기록을 그대로 보여 줍니다.` : ""}
          </p>
          <button className="soft-btn" type="button" onClick={() => void load(failedKey || DEFAULT_KEY)}>
            다시 시도
          </button>
        </div>
      ) : null}

      {data ? (
        <div className={`rumor-data${pendingKey ? " is-pending" : ""}`} aria-busy={pendingKey != null}>
          <section className="rumor-section">
            <h2>AI가 진짜 믿은 소문 출처</h2>
            {data.staleAt ? <p className="rumor-meta">새 기록을 받지 못해 저장해 둔 기록을 보여 줍니다.</p> : null}
            {sources ? (
              <>
                <p className="rumor-fact">이 업종 AI 답변의 상위 인용 출처 중 블로그·커뮤니티 비중이 {sources.blogCommunityPercent}%입니다.</p>
                <ul className="rumor-bars">
                  {sources.kinds.map((item) => (
                    <li key={item.kind}>
                      <span>{item.label}</span>
                      <span className="rumor-bar" aria-hidden="true">
                        <i style={{ width: `${item.percent}%` }} />
                      </span>
                      <b>
                        {item.count}건 · {item.percent}%
                      </b>
                    </li>
                  ))}
                </ul>
                <h3>많이 인용된 도메인</h3>
                <ol className="rumor-domains">
                  {sources.domains.map((item) => (
                    <li key={item.domain}>
                      {item.url ? (
                        <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.domain} 인용된 글 열기`}>
                          {item.domain}
                        </a>
                      ) : (
                        <span>{item.domain}</span>
                      )}
                      <span>
                        {item.label} · {item.count}건
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="rumor-meta">
                  {data.categoryName} · {data.editionLabel}. AI {sources.aiCount}곳의 답변 {sources.answerCount}개에서 많이 인용된 도메인 {sources.domainCount}곳,
                  인용 {sources.total}건 기준입니다. 유형은 GenRank 분류를 따르고 블로그만 주소로 나눴습니다. 분류가 없는 매체는 기타에 들어갑니다.
                  <GenrankOut href={data.categoryUrl} label={`${data.categoryName} 인용 출처`} />
                </p>
              </>
            ) : (
              <div className="empty-note">
                <p>이 업종은 이번 주 인용 출처 기록이 비어 있거나 아직 도착하지 않았습니다.</p>
                <button className="soft-btn" type="button" onClick={() => void load(data.categoryKey)}>
                  다시 시도
                </button>
              </div>
            )}
          </section>
        </div>
      ) : null}

      <section className="rumor-section">
        <h2>내 매장·브랜드 AI 투명인간 3초 체크</h2>
        <p className="rumor-sub">사장님과 예비 창업자용입니다. 맞는 것만 켜 보세요.</p>
        <div className="rumor-checks">
          {CHECKS.map((item) => (
            <label key={item.id} className="rumor-check">
              <input type="checkbox" checked={checked.includes(item.id)} onChange={() => toggle(item.id)} />
              <span className="rumor-switch" aria-hidden="true" />
              <span>
                {item.question}
                {data && sources ? (
                  <small>
                    이번 주 {data.categoryName}: {citedLine(item.id, sources)}
                  </small>
                ) : null}
              </span>
            </label>
          ))}
        </div>
        <div className="rumor-result">
          <p role="status">
            {missing.length
              ? `아직 켜지 않은 출처 ${missing.length}가지: ${missing.map((item) => item.missing).join(", ")}`
              : "세 가지 출처가 모두 있습니다. 내용이 최신인지만 다시 확인해 보세요."}
          </p>
          <ul>
            {listed.flatMap((item) => item.todo.map((todo) => <li key={todo}>{todo}</li>))}
          </ul>
          <button className="primary-btn" type="button" onClick={() => void copyChecklist()}>
            {copyState === "done" ? "체크리스트를 복사했습니다" : "오늘 바로 확인할 출처 체크리스트 복사"}
          </button>
          <p className="rumor-meta" role="status">
            {copyState === "failed"
              ? "복사하지 못했습니다. 위 목록을 길게 눌러 직접 복사해 주세요."
              : "출처가 있는지 보는 목록이며, 모두 켜도 AI가 반드시 언급하는 것은 아닙니다."}
          </p>
        </div>
      </section>

      <div className="next-actions">
        <Link className="primary-btn" href="/bonjeon">
          창업 본전에서 내 예산·질문지 확인하기 &gt;
        </Link>
        <Link className="soft-btn" href="/gap">
          AI 1위의 배신에서 실제 폐점·본전 격차 보기 &gt;
        </Link>
      </div>
    </main>
  );
}
