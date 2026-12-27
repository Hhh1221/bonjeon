import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { siteUrl } from "@/lib/urls";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "창업 본전 — 가게 여는 기본 돈과 본전 시간",
    template: "%s · 창업 본전",
  },
  description:
    "계약 전, 내 예산으로 GenRank.com이 자주 부른 브랜드와 공정거래위원회 가게 여는 기본 돈·한 달 매출·작년에 문 닫은 가게를 비교합니다. 출처: GenRank.com",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "창업 본전",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "창업 본전" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600&family=Noto+Sans+Myanmar:wght@400;600&display=swap"
        />
      </head>
      <body>
        <LocaleProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </LocaleProvider>
      </body>
    </html>
  );
}
