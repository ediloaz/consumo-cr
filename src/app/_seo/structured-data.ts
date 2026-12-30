import { AUTHOR_URL, SITE_NAME, SITE_URL } from "@/site";
import { absoluteUrl, type PageMeta } from "./metadata";

/** A schema.org node, serialized as JSON-LD. */
export type JsonLdNode = { readonly [key: string]: unknown };

const WEBSITE_ID = `${SITE_URL}/#website`;

const AUTHOR = {
  "@type": "Person",
  name: "ediloaz",
  url: AUTHOR_URL,
} as const;

/** Wraps the nodes of a page in one document, linked by `@id`. */
export function jsonLdGraph(nodes: readonly JsonLdNode[]): JsonLdNode {
  return { "@context": "https://schema.org", "@graph": nodes };
}

export function websiteNode(description: string): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: SITE_NAME,
    description,
    inLanguage: "es-CR",
    author: AUTHOR,
  };
}

/** The calculator. No rating or review: there are none to show. */
export function webApplicationNode(page: PageMeta): JsonLdNode {
  return {
    "@type": "WebApplication",
    "@id": `${absoluteUrl(page.path)}#app`,
    name: SITE_NAME,
    url: absoluteUrl(page.path),
    description: page.description,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requiere JavaScript para recalcular.",
    inLanguage: "es-CR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CRC" },
    author: AUTHOR,
    isPartOf: { "@id": WEBSITE_ID },
  };
}

/** A content page of the site, with the date its copy or data last changed. */
export function webPageNode(page: PageMeta, dateModified: string): JsonLdNode {
  const url = absoluteUrl(page.path);
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: "es-CR",
    dateModified,
    isPartOf: { "@id": WEBSITE_ID },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    about: { "@type": "Country", name: "Costa Rica" },
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbNode(
  path: string,
  crumbs: readonly Crumb[],
): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export interface ResolvedFaq {
  question: string;
  answer: string;
}

export function faqNode(
  path: string,
  faqs: readonly ResolvedFaq[],
): JsonLdNode {
  return {
    "@type": "FAQPage",
    "@id": `${absoluteUrl(path)}#faq`,
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** Serialized for a `<script>` tag: `<` is escaped so no text can close it. */
export function serializeJsonLd(node: JsonLdNode): string {
  return JSON.stringify(node).replace(/</g, "\\u003c");
}
