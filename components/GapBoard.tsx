"use client";

import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { useBoothPick, FTC_TABS } from "@/lib/boothPick";
import type { GapBrand, GapPayload } from "@/lib/gap";
import { bonjeonPath } from "@/lib/urls";

const DEFAULT_KEY = "places-cafes";
const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;
const manWon = (thousand: number) => `${Math.round(thousand / 10).toLocaleString("ko-KR")}만 원`;

function CardFoot({ brand, edition }: { brand: GapBrand; edition: string }) {
  return (
    <>
      <p className="rumor-meta">
        {edition} · 공정위 {brand.year}년 공시
        <GenrankOut href={brand.genrankUrl} label={`${brand.name} GenRank.com 페이지`} />
      </p>
      <Link className="soft-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
        창업 본전에서 내 예산으로 대조하기 &gt;
      </Link>
    </>
  );
}

function TwistCards({ data }: { data: GapPayload }) {
  if (!data.twist) return null;
  const { shaky, quick, lead, medianExitRate } = data.twist;
  const faster = quick?.months != null && lead.months != null ? Math.round(lead.months) - Math.round(quick.months) : 0;
  return (
    <div className="rumor-cards">
      <article className="rumor-card is-shaky">
        <h3>AI 언급은 높은데 폐점·명의변경이 많은 곳</h3>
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
          <h3>AI 순위는 낮지만 예상 본전이 빠른 숨은 알짜</h3>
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

function GapList({ data }: { data: GapPayload }) {
  if (!data.gaps.length) {
    return <p className="rumor-meta">이번 주에는 순위와 폐점·본전이 뚜렷하게 어긋난 곳을 더 찾지 못했습니다.</p>;
  }
  return (
    <ol className="gap-list">
      {data.gaps.map((item) => (
        <li key={`${item.kind}-${item.brand.id}`} className="gap-item">
          <p className="gap-kind">{item.kind === "exit" ? "순위는 앞인데 폐점·명의변경이 많음" : "순위는 뒤인데 본전이 빠름"}</p>
          <p className="rumor-name">
            <strong>{item.brand.name}</strong> AI {item.brand.rank}위
          </p>
          {item.kind === "exit" ? (
            <p>
              폐점 {item.brand.closed.toLocaleString("ko-KR")}곳 · 명의변경 {item.brand.nameChanged.toLocaleString("ko-KR")}곳 · 비율{" "}
              {percent(item.brand.exitRate)}
            </p>
          ) : (
            <p>
              창업비 {manWon(item.brand.startupThousand)} · 예상 본전 약 {Math.round(item.brand.months || 0)}개월
              {item.monthGap ? ` · AI ${data.twist?.lead.rank}위보다 약 ${item.monthGap}개월 빠름` : ""}
            </p>
          )}
          <CardFoot brand={item.brand} edition={data.editionLabel} />
        </li>
      ))}
    </ol>
  );
}

export function GapBoard({
  initial,
  initialNote,
  categories,
}: {
  initial: GapPayload | null;
  initialNote: string;
  categories: Array<{ key: string; name: string }>;
}) {
  const incomplete = !initial || (initial.hasFtc && !initial.twist);
  const { data, pendingKey, failedKey, note, load, shownKey } = useBoothPick("/api/gap", initial, initialNote, DEFAULT_KEY, incomplete);

  return (
    <main className="bonjeon-page rumor-page">
      <h1>AI 1위의 배신</h1>
      <p className="rumor-sub">AI 순위와 실제 생존·본전 기록을 맞대 봅니다. 출처: GenRank.com</p>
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
            <h2>업종별 대비</h2>
            <p className="rumor-sub">
              {data.categoryName} · {data.editionLabel}
              <GenrankOut href={data.categoryUrl} label={`${data.categoryName} GenRank.com 카테고리`} />
            </p>
            {data.staleAt ? <p className="rumor-meta">새 기록을 받지 못해 저장해 둔 기록을 보여 줍니다.</p> : null}
            {data.twist ? (
              <TwistCards data={data} />
            ) : (
              <div className="empty-note">
                <p>
                  {data.hasFtc
                    ? "이번 주 순위와 공정위 공시를 아직 맞추지 못했습니다. 카페·외식·식당 중에서 다시 골라 주세요."
                    : "이 업종은 공정위 가맹 데이터가 없어 폐점·본전 대조를 할 수 없습니다. 카페·외식·식당에서 볼 수 있습니다."}
                </p>
                <button className="soft-btn" type="button" onClick={() => void load(data.hasFtc ? data.categoryKey : DEFAULT_KEY)}>
                  {data.hasFtc ? "다시 시도" : "카페 업종으로 돌아가기"}
                </button>
              </div>
            )}
          </section>

          {data.twist ? (
            <section className="rumor-section">
              <h2>업종 내 반전</h2>
              <p className="rumor-sub">순위와 실제 기록이 어긋난 곳을 최대 5곳까지 보여 줍니다.</p>
              <GapList data={data} />
            </section>
          ) : null}
        </div>
      ) : null}
      <Link className="primary-btn" href="/rumor">
        AI 소문방에서 AI가 믿은 출처 까보기 &gt;
      </Link>
    </main>
  );
}
