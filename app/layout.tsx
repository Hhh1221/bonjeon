import type { Metadata } from "next";
import { LocaleProvider } from "@/components/LocaleProvider";
import { VillageShell } from "@/components/VillageShell";
import { SITE_URL } from "@/lib/urls";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "랭크빌리지 · AI 지오게서",
    template: "%s · 랭크빌리지",
  },
  description:
    "가게 이름, 지금 날씨, 아파트 매매가, 풍경 사진으로 숨겨진 동네를 지도에 찍는 다섯 라운드 게임입니다.",
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: SITE_URL,
    siteName: "랭크빌리지",
    title: "랭크빌리지 · AI 지오게서",
    description:
      "가게 이름, 지금 날씨, 아파트 매매가, 풍경 사진으로 숨겨진 동네를 지도에 찍는 다섯 라운드 게임입니다.",
    images: [{ url: "/opengraph-image.png", width: 1280, height: 720, alt: "랭크빌리지 · AI 지오게서" }],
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
