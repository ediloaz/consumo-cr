import { SITE_NAME, SITE_URL } from "@/site";
import type { Metadata } from "next";

/** Absolute address of a path of the site: `/` is the bare origin. */
export function absoluteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

/** The social card of every page: one static image of the brand. */
export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Consumo CR: calculá cuánto gasta cada electrodoméstico en colones, con la tarifa residencial de tu distribuidora",
  type: "image/png",
} as const;

export interface PageMeta {
  path: string;
  title: string;
  description: string;
}

/**
 * Title, description, canonical and social cards of a page. The canonical
 * never carries query parameters, so a configured calculator link always
 * consolidates on the clean URL. Every page shares the same card image: a
 * page's own `openGraph` would otherwise drop the one of the root.
 *
 * `absoluteTitle` skips the layout template: the home page title already
 * carries the site name, and the template does not reach a page of the same
 * segment as the layout anyway.
 */
export function pageMetadata(
  page: PageMeta,
  { absoluteTitle = false }: { absoluteTitle?: boolean } = {},
): Metadata {
  const url = absoluteUrl(page.path);
  const fullTitle = absoluteTitle ? page.title : `${page.title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: page.title } : page.title,
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_CR",
      siteName: SITE_NAME,
      url,
      title: fullTitle,
      description: page.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: page.description,
      images: [OG_IMAGE],
    },
  };
}
