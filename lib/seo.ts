import type { Metadata } from "next";
import { siteUrl } from "./urls";

export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  imagePath: string;
}): Metadata {
  const base = siteUrl();
  const url = `${base}${input.path === "/" ? "" : input.path}`;
  const image = `${base}${input.imagePath}`;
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
      siteName: "창업 본전",
      images: [{ url: image, width: 1200, height: 630, alt: input.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [image],
    },
  };
}
