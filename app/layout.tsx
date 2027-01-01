import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { VillageShell } from "@/components/VillageShell";
import { SITE_URL } from "@/lib/urls";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "랭크빌리지 · 우리 동네 AI 편식 경보",
    template: "%s · 랭크빌리지",
  },
  description:
    "전국 84개 지역에서 AI가 어떤 가게만 편식해 부르는지, 실제 인용 글과 전국 프랜차이즈 비율을 바로 까봅니다. 출처: GenRank.com",
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: SITE_URL,
    siteName: "랭크빌리지",
    title: "랭크빌리지 · 우리 동네 AI 편식 경보",
    description:
      "전국 84개 지역에서 AI가 어떤 가게만 편식해 부르는지, 실제 인용 글과 전국 프랜차이즈 비율을 바로 까봅니다. 출처: GenRank.com",
    images: [{ url: "/opengraph-image.png", width: 1280, height: 720, alt: "랭크빌리지 · 우리 동네 AI 편식 경보" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
        <link rel="preload" href="/fonts/SUITE-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/GmarketSansBold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
      </head>
      <body className="rank-fonts">
        <LocaleProvider>
          <VillageShell>{children}</VillageShell>
        </LocaleProvider>
      </body>
    </html>
  );
}
