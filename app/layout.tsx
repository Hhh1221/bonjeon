import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { RankHeader } from "@/components/RankHeader";
import { siteUrl } from "@/lib/urls";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "순위뽑기 — AI가 많이 부를수록 무거워서 미끄러집니다",
    template: "%s · 순위뽑기",
  },
  description:
    "GenRank.com 언급 기록으로 움직이는 레트로 인형뽑기 기계입니다. 많이 불린 브랜드는 무거워 미끄러지고, 작은 인형이 희귀템입니다. 출처: GenRank.com",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "랭크빌리지",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "순위뽑기" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/fonts-archive/GmarketSans/GmarketSans.css" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/sun-typeface/SUITE@2/fonts/static/woff2/SUITE.css" />
      </head>
      <body>
        <LocaleProvider>
          <RankHeader />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
