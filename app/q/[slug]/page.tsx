import type { Metadata } from "next";
import Link from "next/link";
import { ErrorPanel } from "@/components/ErrorPanel";
import { findQuestion } from "@/lib/questions";
import { brandsForCategory, findBrand, FTC_DATA } from "@/lib/ftc";
import { formatEditionKo } from "@/lib/dates";
import { getQuestionResults } from "@/lib/genrank";
import { brandPath, categoryPath, genrankQuestionUrl } from "@/lib/urls";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const known = findQuestion(decodeURIComponent(slug));
  const title = known?.text || decodeURIComponent(slug);
  return {
    title,
    description: `${title} · GenRank.com 측정 질문과 공정위 대조. 출처: GenRank.com`,
  };
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const known = findQuestion(decoded);
  const results = await getQuestionResults(decoded, FTC_DATA.meta.genrankWeekStart);
  if (!results.ok) {
    return (
      <ErrorPanel
        title="질문 기록을 열 수 없습니다"
        message={`${results.message} 저장된 기록이 없으면 내일 한도가 회복된 뒤 다시 열 수 있습니다.`}
        retryAfterSeconds={results.retryAfterSeconds}
      />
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
      </section>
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
            </li>
          ))}
        </ul>
      </section>
      {known ? (
        <p>
          <Link href={categoryPath(known.categoryKey)}>이 업종 대조 허브</Link>
        </p>
      ) : null}
      <p className="muted">
        관련 매칭 브랜드 {known ? brandsForCategory(known.categoryKey).length : 0}곳 ·{" "}
        <a href={genrankQuestionUrl(decoded)} rel="noreferrer">
          GenRank.com 원문
        </a>
      </p>
    </main>
  );
}
