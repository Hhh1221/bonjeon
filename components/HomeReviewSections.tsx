import Link from "next/link";
import { CopyQuestionsButton } from "@/components/CopyQuestionsButton";
import { GenrankOut } from "@/components/GenrankOut";
import type { BonjeonBrand } from "@/lib/bonjeonCalc";
import { paybackMonths } from "@/lib/bonjeonCalc";
import { discoverySentence } from "@/lib/discovery";
import { formatManwon, formatMonths, formatWon, t } from "@/lib/i18n";
import type { CapsuleDetail, MachineDoll } from "@/lib/machine";
import { BONJEON_BUDGET_PATH, BONJEON_QUESTIONS_PATH, GENRANK_LINK, machinePath } from "@/lib/urls";

const HOME_MARGIN = 0.15;

function mentionText(doll: MachineDoll, detail?: CapsuleDetail) {
  const total = detail?.aiTotal ?? doll.aiTotal;
  const hit = detail?.aiMentioned.length ?? doll.aiMentioned.length;
  if (total == null) return "언급 기록 없음";
  return `언급한 AI ${total}개 중 ${hit}곳`;
}

function pickRecords(dolls: MachineDoll[], details: CapsuleDetail[]) {
  const byId = new Map(details.map((item) => [item.id, item]));
  const ranked = [...dolls].sort((a, b) => a.rank - b.rank);
  const top = ranked.slice(0, 3);
  const topIds = new Set(top.map((doll) => doll.id));
  const rare = ranked
    .filter((doll) => !topIds.has(doll.id))
    .sort((a, b) => {
      const aHit = byId.get(a.id)?.aiMentioned.length ?? a.aiMentioned.length;
      const bHit = byId.get(b.id)?.aiMentioned.length ?? b.aiMentioned.length;
      return aHit - bHit || b.rank - a.rank;
    })
    .slice(0, 2);
  return [...top, ...rare].map((doll) => ({ doll, detail: byId.get(doll.id) }));
}

function consultQuestions(left: BonjeonBrand, right: BonjeonBrand) {
  const closedMore = left.closed + left.nameChanged >= right.closed + right.nameChanged ? left : right;
  const leftMonths = paybackMonths(left.startupThousand, left.avgSalesThousand, HOME_MARGIN);
  const rightMonths = paybackMonths(right.startupThousand, right.avgSalesThousand, HOME_MARGIN);
  const slower =
    leftMonths != null && rightMonths != null
      ? leftMonths >= rightMonths
        ? left
        : right
      : left.startupThousand >= right.startupThousand
        ? left
        : right;
  const faster = slower === left ? right : left;
  const monthGap = leftMonths != null && rightMonths != null ? Math.abs(Math.round(leftMonths) - Math.round(rightMonths)) : 0;
  const costGap = formatWon("ko", Math.abs(left.startupThousand - right.startupThousand) * 1000);
  const aiBetter = left.rank <= right.rank ? left : right;
  const monthlySales = formatWon("ko", (left.avgSalesThousand * 1000) / 12);
  const code = slower.name.charCodeAt(slower.name.length - 1);
  const batchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  const slowerTopic = t("ko", batchim ? "topicEun" : "topicNeun");
  const paybackQuestion =
    monthGap > 0
      ? t("ko", "qGap", { slower: slower.name, slowerTopic, faster: faster.name, months: monthGap, cost: costGap })
      : t("ko", "qSimilar", { slower: slower.name, faster: faster.name, cost: costGap });
  return [
    t("ko", "qCost", { name: left.name, cost: formatManwon("ko", left.startupThousand) }),
    t("ko", "qSales", { name: left.name, sales: monthlySales }),
    t("ko", "qExit", { name: closedMore.name, closed: closedMore.closed, changed: closedMore.nameChanged }),
    paybackQuestion,
    t("ko", "qReturn", { name: aiBetter.name }),
  ];
}

function brandLine(brand: BonjeonBrand) {
  const months = paybackMonths(brand.startupThousand, brand.avgSalesThousand, HOME_MARGIN);
  return `${brand.name} (AI ${brand.rank}위: 폐점 ${brand.closed} + 양도양수 ${brand.nameChanged} = ${brand.exitCount}곳, 폐점·명의변경 비율 ${(brand.exitRate * 100).toFixed(1)}%, 본전 ${formatMonths("ko", months)})`;
}

export function HomeReviewSections({
  categoryName,
  weekLabel,
  categoryUrl,
  dolls,
  details,
  brands,
  left,
  right,
  hasFtcCategory,
}: {
  categoryName: string;
  weekLabel: string;
  categoryUrl: string;
  dolls: MachineDoll[];
  details: CapsuleDetail[];
  brands: BonjeonBrand[];
  left: BonjeonBrand | null;
  right: BonjeonBrand | null;
  /** 공정위 공시와 맞춰 보는 업종(카페·외식·식당)이면 true */
  hasFtcCategory: boolean;
}) {
  const records = pickRecords(dolls, details);
  const loadedIds = new Set(dolls.map((doll) => doll.id));
  const discovery = discoverySentence(brands.filter((brand) => loadedIds.has(brand.id)));
  const questions = left && right ? consultQuestions(left, right) : [];

  return (
    <div className="home-review">
      {discovery ? (
        <section className="home-discovery" aria-label="이번 주 발견">
          <p className="discovery-line">{discovery}</p>
          <p className="discovery-note">
            {categoryName} 이번 주 순위
            <GenrankOut href={categoryUrl} label={`${categoryName} GenRank.com 카테고리`} /> · 공정위 {brands[0].year}년 공시 · 남는 비율 15%로 계산
          </p>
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
      <section className="home-review-card" aria-labelledby="home-records-title">
        <h2 id="home-records-title">이번 주 기계 속 실제 기록</h2>
        <p>
          {categoryName}
          <GenrankOut href={categoryUrl} label={`${categoryName} GenRank.com 카테고리`} /> · {weekLabel} · 출처: GenRank.com
        </p>
        {records.length ? (
          <ul className="home-record-list">
            {records.map(({ doll, detail }) => {
              const partners = detail?.partners?.length ? detail.partners : doll.partners;
              const sources = detail?.sources?.length ? detail.sources : doll.sources;
              return (
                <li key={doll.id}>
                  <p>
                    <a href={doll.genrankUrl} {...GENRANK_LINK}>
                      {doll.name}
                    </a>
                    <GenrankOut href={doll.genrankUrl} label={`${doll.name} GenRank.com 페이지`} /> · {doll.rank}위 · {mentionText(doll, detail)} · {detail?.stamp || doll.stamp}
                  </p>
                  <p>
                    대표 동시 언급:{" "}
                    {partners.length
                      ? partners.slice(0, 2).map((item, index) => (
                          <span key={item.id}>
                            {index ? ", " : ""}
                            {item.name} {item.answers}
                            <GenrankOut short href={item.genrankUrl} label={`${item.name} GenRank.com 페이지`} />
                          </span>
                        ))
                      : "이번 그래프에 단짝 기록이 없습니다"}
                  </p>
                  {sources.length ? (
                    <p>
                      AI가 참고한 출처:{" "}
                      {sources.slice(0, 2).map((item, index) => (
                        <span key={`${item.domain}-${item.url || "none"}`}>
                          {index ? ", " : ""}
                          {item.url ? (
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
                              {item.domain}
                            </a>
                          ) : (
                            item.domain
                          )}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty-note">
            <p>이 카테고리는 이번 주 측정 기록이 비어 있습니다. 카페 기계에서는 바로 볼 수 있습니다.</p>
            <Link className="soft-btn" href={machinePath("places-cafes")}>
              카페 기계로 돌아가기
            </Link>
          </div>
        )}
      </section>

      <section className="home-review-card" aria-labelledby="home-bonjeon-title">
        <h2 id="home-bonjeon-title">창업 본전: AI 1위와 실제 유지력</h2>
        {left && right ? (
          <>
            <p>
              <a href={left.genrankUrl} {...GENRANK_LINK}>
                {brandLine(left)}
              </a>
              <GenrankOut href={left.genrankUrl} label={`${left.name} GenRank.com 페이지`} />
            </p>
            <p>
              <a href={right.genrankUrl} {...GENRANK_LINK}>
                {brandLine(right)}
              </a>
              <GenrankOut href={right.genrankUrl} label={`${right.name} GenRank.com 페이지`} />
            </p>
            <p>공정위 공시와 GenRank.com 순위로 계산했습니다. 마진 15% 기준이며 실제 품질·판매 순위가 아닙니다. 출처: GenRank.com</p>
            <div className="home-review-actions">
              <CopyQuestionsButton questions={questions} />
              <Link href="/bonjeon">두 브랜드 본전·폐점 자세히 비교하기 →</Link>
            </div>
          </>
        ) : (
          <div className="empty-note">
            <p>
              {hasFtcCategory
                ? "이번 주 순위와 공정위 공시를 아직 맞추지 못했습니다. 창업 본전 부스에서 다시 확인해 주세요."
                : `${categoryName}에는 공정위 가맹 공시와 맞춰 볼 브랜드가 없습니다. 본전 비교는 카페·외식·식당에서 됩니다.`}
            </p>
            <Link className="soft-btn" href="/bonjeon">
              창업 본전에서 카페 브랜드 비교하기 →
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
