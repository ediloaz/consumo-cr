import { APPLIANCE_PAGES } from "@/data/content/appliance-pages";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import AppliancePageRoute, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from "./page";

const SLUGS = [
  "aire-acondicionado",
  "ducha-electrica",
  "refrigeradora",
  "freidora-de-aire",
  "ventilador",
  "computadora",
  "lavadora",
];

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function html(slug: string): Promise<string> {
  return renderToString(await AppliancePageRoute(params(slug)));
}

/** The JSON-LD of a page, parsed: it has to be valid JSON. */
function jsonLd(markup: string): { "@graph": { "@type": string }[] } {
  const match = markup.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  expect(match).not.toBeNull();
  return JSON.parse(match?.[1] ?? "");
}

describe("/consumo/[slug]", () => {
  test("prerenders exactly the seven appliance pages and nothing else", () => {
    expect(generateStaticParams()).toEqual(SLUGS.map((slug) => ({ slug })));
    expect(dynamicParams).toBe(false);
  });

  test("gives every page its own title, description and clean canonical", async () => {
    const metadata = await Promise.all(
      SLUGS.map((slug) => generateMetadata(params(slug))),
    );
    const titles = metadata.map((meta) => meta.title);
    const descriptions = metadata.map((meta) => meta.description);
    const canonicals = metadata.map((meta) => meta.alternates?.canonical);

    expect(new Set(titles).size).toBe(SLUGS.length);
    expect(new Set(descriptions).size).toBe(SLUGS.length);
    expect(canonicals).toEqual(
      SLUGS.map((slug) => `https://consumo.ediloaz.com/consumo/${slug}`),
    );
    for (const meta of metadata) {
      expect(String(meta.description).length).toBeLessThanOrEqual(170);
      expect(meta.openGraph?.images).toBeDefined();
      expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    }
  });

  test("answers an unknown slug with a 404", async () => {
    await expect(AppliancePageRoute(params("televisor"))).rejects.toThrow();
    await expect(generateMetadata(params("televisor"))).rejects.toThrow();
  });

  test.each(SLUGS)(
    "%s carries its heading, examples, FAQ and structured data in the HTML",
    async (slug) => {
      const page = APPLIANCE_PAGES.find((item) => item.slug === slug);
      const markup = await html(slug);

      expect(markup.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(markup).toContain(page?.heading);
      expect(markup).toContain(page?.examples.heading);
      expect(markup).toContain("Preguntas frecuentes");
      expect(markup).toContain(page?.faqs[0]?.question);
      expect(markup).not.toMatch(/NaN|Infinity|undefined/);

      const types = jsonLd(markup)["@graph"].map((node) => node["@type"]);
      expect(types).toEqual(["WebPage", "BreadcrumbList", "FAQPage"]);
    },
  );
});
