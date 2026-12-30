"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { copyText } from "@/components/CopyQuestionsButton";
import { GenrankOut } from "@/components/GenrankOut";
import type { RumorBrand, RumorPayload, RumorSources } from "@/lib/rumor";
import { bonjeonPath } from "@/lib/urls";

const DEFAULT_KEY = "places-cafes";
const FTC_TABS = [
  { key: "places-cafes", name: "카페" },
  { key: "services-restaurant-brands", name: "외식" },
  { key: "places-dining", name: "식당" },
];
const TIMEOUT_MS = 10_000;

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

const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;
const manWon = (thousand: number) => `${Math.round(thousand / 10).toLocaleString("ko-KR")}만 원`;

/** 체크 항목마다 고른 업종에서 AI가 실제로 인용한 건수를 붙인다. */
function citedLine(id: CheckId, sources: RumorSources) {
  const count = (kind: string) => sources.kinds.find((item) => item.kind === kind)?.count || 0;
  if (id === "blog") return `블로그 인용 ${count("blog")}건`;
  if (id === "place") return `지도·목록형 사이트 인용 ${sources.directoryCount}건`;
  return `커뮤니티·SNS·영상·언론 인용 ${count("community") + count("social") + count("media")}건`;
}

function CardFoot({ brand, edition }: { brand: RumorBrand; edition: string }) {
  return (
    <>
      <p className="rumor-meta">
        {edition} · 공정위 {brand.year}년 공시
        <GenrankOut href={brand.genrankUrl} label={`${brand.name} GenRank.com 페이지`} />
      </p>
      <Link className="soft-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
        /bonjeon에서 내 예산으로 대조하기 →
      </Link>
    </>
  );
}

function TwistCards({ data }: { data: RumorPayload }) {
  if (!data.twist) return null;
  const { shaky, quick, lead, medianExitRate } = data.twist;
  const faster = quick?.months != null && lead.months != null ? Math.round(lead.months) - Math.round(quick.months) : 0;
  return (
    <div className="rumor-cards">
      <article className="rumor-card is-shaky">
        <h3>AI 언급은 높은데 명의변경·폐점 건수가 많은 브랜드</h3>
        <p className="rumor-name">
          <strong>{shaky.name}</strong> AI {shaky.rank}위
        </p>
        <dl>
          <div>
            <dt>폐점</dt>
            <dd>{shaky.closed.toLocaleString("ko-KR")}곳</dd>
          </div>
          <div>
            <dt>명의변경</dt>
            <dd>{shaky.nameChanged.toLocaleString("ko-KR")}곳</dd>
          </div>
          <div>
            <dt>폐점·명의변경 비율</dt>
            <dd>{percent(shaky.exitRate)}</dd>
          </div>
        </dl>
        <p>
          {shaky.exitRate > medianExitRate
            ? `가맹점 ${shaky.franchiseCount.toLocaleString("ko-KR")}곳 기준입니다. 맞춰 본 브랜드의 중간값은 ${percent(medianExitRate)}입니다.`
            : `AI 순위 앞쪽에서는 건수가 가장 많지만, 비율은 맞춰 본 브랜드의 중간값(${percent(medianExitRate)})을 넘지 않습니다.`}
        </p>
        <CardFoot brand={shaky} edition={data.editionLabel} />
      </article>

      {quick && quick.months != null ? (
        <article className="rumor-card">
          <h3>AI 순위는 상대적으로 낮지만 예상 본전이 빠른 브랜드</h3>
          <p className="rumor-name">
            <strong>{quick.name}</strong> AI {quick.rank}위
          </p>
          <dl>
            <div>
              <dt>창업비</dt>
              <dd>{manWon(quick.startupThousand)}</dd>
            </div>
            <div>
              <dt>예상 본전</dt>
              <dd>약 {Math.round(quick.months)}개월</dd>
            </div>
            <div>
              <dt>가맹점</dt>
              <dd>{quick.franchiseCount.toLocaleString("ko-KR")}곳</dd>
            </div>
          </dl>
          <p>
            {faster > 0 ? (
              <>
                AI {lead.rank}위 {lead.name}
                <GenrankOut short href={lead.genrankUrl} label={`${lead.name} GenRank.com 페이지`} />
                보다 약 {faster}개월 빠릅니다.{" "}
              </>
            ) : (
              "AI 순위 뒤쪽 브랜드 중에서는 가장 빠릅니다. "
            )}
            평균 매출의 15%가 남는다고 본 값이며 보증금·권리금·월세는 빠져 있습니다.
          </p>
          <CardFoot brand={quick} edition={data.editionLabel} />
        </article>
      ) : null}
    </div>
  );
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
  const [data, setData] = useState(initial);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(initial ? null : DEFAULT_KEY);
  const [note, setNote] = useState(initialNote);
  const [checked, setChecked] = useState<CheckId[]>([]);
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const requestRef = useRef<AbortController | null>(null);

  /** 새 기록을 받은 뒤에만 화면을 바꾼다. 빨리 여러 번 고르면 마지막 것만 쓴다. */
  const load = useCallback(async (key: string) => {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    const timer = window.setTimeout(() => request.abort(), TIMEOUT_MS);
    setPendingKey(key);
    setNote("");
    let message = "";
    try {
      const response = await fetch(`/api/rumor?category=${encodeURIComponent(key)}`, { signal: request.signal });
      const body = (await response.json()) as { ok: true; data: RumorPayload } | { ok: false; message?: string };
      if (requestRef.current !== request) return;
      if (body.ok) {
        setData(body.data);
        setCopyState("idle");
      } else {
        message = body.message || "이 업종의 기록을 받지 못했습니다.";
      }
    } catch {
      message = "이 업종의 기록을 받지 못했습니다.";
    } finally {
      window.clearTimeout(timer);
    }
    if (requestRef.current !== request) return;
    setPendingKey(null);
    setNote(message);
    setFailedKey(message ? key : null);
  }, []);

  // 첫 HTML을 만들 때 빠진 기록이 있으면 한 번만 다시 받는다.
  const incomplete = !initial || !initial.sources || (initial.hasFtc && !initial.twist);
  useEffect(() => {
    if (incomplete) void load(DEFAULT_KEY);
    return () => {
      const request = requestRef.current;
      requestRef.current = null;
      request?.abort();
    };
  }, [incomplete, load]);

  const shownKey = pendingKey || data?.categoryKey || DEFAULT_KEY;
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
      <h1>AI가 믿은 소문, 실제 기록과 맞대 봅니다</h1>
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
            <h2>AI 1위의 배신</h2>
            <p className="rumor-sub">
              {data.categoryName} AI 순위 vs 실제 생존
              <GenrankOut href={data.categoryUrl} label={`${data.categoryName} GenRank.com 카테고리`} />
            </p>
            {data.staleAt ? <p className="rumor-meta">새 기록을 받지 못해 저장해 둔 기록을 보여 줍니다.</p> : null}
            {data.twist ? (
              <TwistCards data={data} />
            ) : (
              <div className="empty-note">
                <p>
                  {data.hasFtc
                    ? "이번 주 순위와 공정위 공시를 아직 맞추지 못했습니다. 아래 AI 출처 판도는 그대로 볼 수 있습니다."
                    : "이 업종은 공정위 가맹 데이터가 없어 아래 AI 출처 판도만 표시합니다. 폐점·본전 대조는 카페·외식·식당에서 됩니다."}
                </p>
                <button className="soft-btn" type="button" onClick={() => void load(data.hasFtc ? data.categoryKey : DEFAULT_KEY)}>
                  {data.hasFtc ? "다시 시도" : "카페 업종으로 돌아가기"}
                </button>
              </div>
            )}
          </section>

          <section className="rumor-section">
            <h2>AI가 진짜 믿은 소문 출처</h2>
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
    </main>
  );
}
