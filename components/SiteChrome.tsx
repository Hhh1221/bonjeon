import Link from "next/link";
import { Scale } from "lucide-react";
import { genrankApiDocsUrl, genrankHomeUrl, ftcViewerUrl } from "@/lib/urls";
import { SOURCE_LINE } from "@/lib/copy";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link className="brand" href="/">
          <Scale className="brand-mark" size={18} strokeWidth={1.6} color="#1F4D3E" />
          창업 본전
        </Link>
        <div className="header-meta">
          <span className="pill-label">매주 GenRank 갱신</span>
          <a className="source-link" href={genrankHomeUrl()} rel="noreferrer">
            {SOURCE_LINE}
          </a>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          <a href={genrankHomeUrl()} rel="noreferrer">
            {SOURCE_LINE}
          </a>
          {" · "}
          <a href={ftcViewerUrl()} rel="noreferrer">
            공정거래위원회 가맹사업 정보공개서
          </a>
        </p>
        <p className="muted">
          GenRank.com 해당 주 측정 기록과 공정거래위원회 공개 숫자를 나란히 보여 주는 참고 정보이며, 창업을 대신 결정해 주거나 특정 브랜드를 밀어 주는 글이 아닙니다.
        </p>
        <p className="muted">
          API 문서:{" "}
          <a href={genrankApiDocsUrl()} rel="noreferrer">
            genrank.com/api/v2/docs.md
          </a>
        </p>
      </div>
    </footer>
  );
}
