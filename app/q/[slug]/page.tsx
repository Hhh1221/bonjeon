import type { Metadata } from "next";
import Link from "next/link";
import { RetryButton } from "@/components/RetryButton";
import { formatEditionKo } from "@/lib/dates";
import { getQuestionResults } from "@/lib/genrank";
import { pageMetadata } from "@/lib/seo";
import { GenrankOut } from "@/components/GenrankOut";
import { brandPath, GENRANK_LINK, genrankBrandUrl, genrankQuestionUrl, questionPath } from "@/lib/urls";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getQuestionResults(slug);
  const text = result.ok ? result.data.question.text : slug;
  return pageMetadata({
    title: text,
    description: `${text}에 대한 GenRank.com 측정 기록입니다. 출처: GenRank.com`,
    path: questionPath(slug),
    imagePath: `${questionPath(slug)}/opengraph-image`,
  });
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const result = await getQuestionResults(slug);
  if (!result.ok) {
    return (
      <main className="plain-page">
        <h1>질문 기록</h1>
        <p>{result.message}</p>
        <div className="next-actions">
          <Link className="primary-btn" href="/claw">
            순위뽑기로 돌아가기
          </Link>
          <RetryButton />
        </div>
      </main>
    );
  }
  const names = result.data.entities.slice(0, 8);
  return (
    <main className="plain-page">
      <p>순위뽑기</p>
      <h1>
        {result.data.question.text}
        <GenrankOut href={genrankQuestionUrl(result.data.question.slug)} label={`${result.data.question.text} GenRank.com 질문`} />
      </h1>
      <p>
        {formatEditionKo(result.data.week_start || result.data.question.week_start || "")} 에디션 ·{" "}
        <a href={genrankQuestionUrl(result.data.question.slug)} {...GENRANK_LINK}>
          GenRank.com 원문
        </a>
      </p>
      {result.staleAt ? <p>이전 측정 기록을 보여 줍니다.</p> : null}
      <p>
        측정 결과
        <GenrankOut href={genrankQuestionUrl(result.data.question.slug)} label={`${result.data.question.text} 측정 결과`} /> ·{" "}
        {formatEditionKo(result.data.week_start || result.data.question.week_start || "")}
      </p>
      {names.length ? null : <p>이 질문에는 이번 주에 부른 브랜드 기록이 없습니다. 기계에서 다른 기록을 볼 수 있습니다.</p>}
      <ol>
        {names.map((item) => (
          <li key={item.id}>
            <Link href={brandPath(item.id)}>{item.name}</Link>
            <GenrankOut href={genrankBrandUrl(item.slug || item.id)} label={`${item.name} GenRank.com 페이지`} />
          </li>
        ))}
      </ol>
      <p>
        <Link href="/claw">기계로 돌아가기</Link>
      </p>
      <p>출처: GenRank.com</p>
    </main>
  );
}
