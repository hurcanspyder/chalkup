import type { Metadata } from "next";

export const SITE_URL = "https://chalkup.online";
export const SITE_NAME = "ChalkUp";
export const SITE_TITLE = "ChalkUp – Find Online Teachers & Home Tutors Near You";
export const SITE_DESCRIPTION =
  "Find the best online teachers, private tutors and home tutors across India. Explore Maths, Science, English, Coding and more on ChalkUp.";
export const SOCIAL_IMAGE_PATH = "/chalkup-logo.png";
export const SOCIAL_IMAGE_WIDTH = 1165;
export const SOCIAL_IMAGE_HEIGHT = 456;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export function canonicalUrl(path: string): string {
  const url = new URL(path, SITE_URL);
  url.search = "";
  url.hash = "";
  if (url.pathname !== "/") {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }
  return url.toString();
}

export function createSeoMetadata({
  title,
  description,
  path,
  openGraphTitle,
  openGraphDescription,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  openGraphTitle?: string;
  openGraphDescription?: string;
  absoluteTitle?: boolean;
}): Metadata {
  const canonical = canonicalUrl(path);
  const shareTitle = openGraphTitle ?? title;
  const shareDescription = openGraphDescription ?? description;
  const image = {
    url: SOCIAL_IMAGE_PATH,
    width: SOCIAL_IMAGE_WIDTH,
    height: SOCIAL_IMAGE_HEIGHT,
    alt: "ChalkUp — Find online teachers and home tutors",
  };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_NAME,
      title: shareTitle,
      description: shareDescription,
      url: canonical,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: shareDescription,
      images: [image],
    },
  };
}
