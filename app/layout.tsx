import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { RankHeader } from "@/components/RankHeader";
import "./globals.css";

const SITE_URL = "https://rank-village.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "랭크빌리지 · 순위뽑기",
    template: "%s · 랭크빌리지",
  },
  description:
    "GenRank.com 언급 기록으로 움직이는 순위뽑기입니다. AI 언급이 많을수록 캡슐이 무거워집니다. 창업 본전에서는 양도양수를 비교합니다. 출처: GenRank.com",
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: SITE_URL,
    siteName: "랭크빌리지",
    title: "랭크빌리지 · 순위뽑기",
    description:
      "순위뽑기(AI 언급이 많을수록 무거워지는 캡슐 뽑기)와 창업 본전(양도양수 비교). 출처: GenRank.com",
    images: [{ url: "/opengraph-image.png", width: 1280, height: 720, alt: "랭크빌리지 · 순위뽑기" }],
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
