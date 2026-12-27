import type { Metadata } from "next";
import Link from "next/link";
import { ErrorPanel } from "@/components/ErrorPanel";
import { findQuestion } from "@/lib/questions";
import { brandsForCategory, findBrand, FTC_DATA } from "@/lib/ftc";
import { formatEditionKo } from "@/lib/dates";
import { getQuestionResults } from "@/lib/genrank";
import { pageMetadata } from "@/lib/seo";
import { brandPath, categoryPath, GENRANK_LINK, genrankBrandUrl, genrankCategoryUrl, genrankQuestionUrl } from "@/lib/urls";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const known = findQuestion(decodeURIComponent(slug));
  const title = known?.text || decodeURIComponent(slug);
  return pageMetadata({
    title,
    description: `${title} · GenRank.com 측정 질문과 공정위 대조. 출처: GenRank.com`,
    path: `/q/${encodeURIComponent(decodeURIComponent(slug))}`,
    imagePath: `/q/${encodeURIComponent(decodeURIComponent(slug))}/opengraph-image`,
  });
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const known = findQuestion(decoded);
  const results = await getQuestionResults(decoded, FTC_DATA.meta.genrankWeekStart);
  if (!results.ok) {
    return (
      <>
        <ErrorPanel
          title="질문 기록을 열 수 없습니다"
          message={`${results.message} 저장된 기록이 없으면 내일 한도가 회복된 뒤 다시 열 수 있습니다.`}
          retryAfterSeconds={results.retryAfterSeconds}
        />
        <p className="wrap muted">
          <a href={genrankQuestionUrl(decoded)} {...GENRANK_LINK}>
            GenRank.com 질문
          </a>
          {known ? (
            <>
              {" · "}
              <a href={genrankCategoryUrl(known.categoryKey)} {...GENRANK_LINK}>
                GenRank.com 업종
              </a>
            </>
          ) : null}
        </p>
      </>
    );
  }
  const text = results.data.question.text || known?.text || decoded;
  const names = results.data.entities.slice(0, 8);
  return (
    <main className="wrap">
      <section className="hero-block">
        <h1>{text}</h1>
        <p className="lead">
          {formatEditionKo(results.data.question.week_start || FTC_DATA.meta.genrankWeekStart)} 에디션 측정 질문 · 출처: GenRank.com
        </p>
        <p className="genrank-link-row">
          <a href={genrankQuestionUrl(results.data.question.slug || decoded)} {...GENRANK_LINK}>
            GenRank.com 질문
          </a>
        </p>
      </section>
      {names.length ? (
        <section className="quiz-card">
          <ul className="inset-list">
            {names.map((entity) => (
              <li key={entity.id}>
                {findBrand(entity.id) ? (
                  <Link className="inset-row" href={brandPath(entity.id)}>
                    {entity.name}
                  </Link>
                ) : (
                  <span className="inset-row">{entity.name}</span>
                )}
                <p className="muted source-foot">
                  <a href={genrankBrandUrl(entity.slug || entity.id)} {...GENRANK_LINK}>
                    GenRank.com 브랜드
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="quiz-card empty-budget">
          <p className="lead">이번 측정 주 질문 응답에 브랜드가 없습니다.</p>
          <p className="muted">업종 허브에서 공정위 숫자와 맞춰 둔 브랜드를 먼저 볼 수 있습니다.</p>
          {known ? (
            <p>
              <Link className="btn" href={categoryPath(known.categoryKey)}>
                이 업종 대조 허브
              </Link>
            </p>
          ) : (
            <p>
              <Link className="btn" href="/">
                첫 화면으로
              </Link>
            </p>
          )}
        </section>
      )}
      {known ? (
        <p>
          <Link href={categoryPath(known.categoryKey)}>이 업종 대조 허브</Link>
        </p>
      ) : null}
      <p className="muted">
        관련 매칭 브랜드 {known ? brandsForCategory(known.categoryKey).length : 0}곳 ·{" "}
        <a href={genrankQuestionUrl(decoded)} {...GENRANK_LINK}>
          GenRank.com 원문
        </a>
      </p>
    </main>
  );
}
