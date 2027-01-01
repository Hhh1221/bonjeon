import type { Metadata } from "next";
import Link from "next/link";
import { BonjeonBoard } from "@/components/BonjeonBoard";
import { NoteText } from "@/components/NoteText";
import { RetryButton } from "@/components/RetryButton";
import { UiText } from "@/components/UiText";
import { loadBonjeon } from "@/lib/bonjeon";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

const base = pageMetadata({
  title: "창업 본전",
  description: "GenRank.com AI 순위와 공정위 폐점·양도양수·본전 시간을 같이 보는 부스입니다. 출처: GenRank.com",
  path: "/bonjeon",
  imagePath: "/bonjeon/opengraph-image",
});

export const metadata: Metadata = {
  ...base,
  title: { absolute: "창업 본전 · 랭크빌리지" },
};

export default async function BonjeonPage() {
  const loaded = await loadBonjeon();
  if ("message" in loaded) {
    return (
      <main className="plain-page">
        <h1>
          <UiText k="boothBonjeon" />
        </h1>
        <p>
          <NoteText message={loaded.message} />
        </p>
        <div className="next-actions">
          <Link className="primary-btn" href="/claw">
            <UiText k="backMachine" />
          </Link>
          <RetryButton />
        </div>
        <p>
          <UiText k="sourceLine" />
        </p>
      </main>
    );
  }
  return (
    <main className="bonjeon-page">
      <BonjeonBoard data={loaded} />
    </main>
  );
}
