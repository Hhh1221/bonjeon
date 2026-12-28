import type { Metadata } from "next";

const SITE_URL = "https://rank-village.vercel.app";

export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  imagePath: string;
  imageWidth?: number;
  imageHeight?: number;
}): Metadata {
  const base = SITE_URL;
  const url = `${base}${input.path === "/" ? "" : input.path}`;
  const image = `${base}${input.imagePath}`;
  const width = input.imageWidth ?? 1200;
  const height = input.imageHeight ?? 630;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url || base },
    openGraph: {
      title: input.title,
      description: input.description,
      url: url || base,
      locale: "ko_KR",
      type: "website",
      siteName: "랭크빌리지",
      images: [{ url: image, width, height, alt: input.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [image],
    },
  };
}
