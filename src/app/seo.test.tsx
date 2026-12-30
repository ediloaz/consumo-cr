import { APPLIANCE_PAGES } from "@/data/content/appliance-pages";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { generateMetadata } from "./consumo/[slug]/page";
import Home, { metadata as homeMetadata } from "./page";
import robots from "./robots";
import sitemap from "./sitemap";
import { serializeJsonLd } from "./_seo/structured-data";

const ORIGIN = "https://consumo.ediloaz.com";

describe("sitemap and robots", () => {
  test("the sitemap lists the home page and the seven appliance pages", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(8);
    expect(new Set(urls).size).toBe(8);
    expect(urls[0]).toBe(ORIGIN);
    for (const url of urls) {
      expect(url.startsWith(ORIGIN)).toBe(true);
      expect(url).not.toContain("?");
    }
    // A real change date, never the build date.
    expect(sitemap()[0]?.lastModified).toBe("2026-12-29");
  });

  test("robots allows everything and points to the sitemap", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: `${ORIGIN}/sitemap.xml`,
    });
  });
});

describe("home page", () => {
  test("uses the requested title and description, with a clean canonical", () => {
    expect(homeMetadata.title).toEqual({
      absolute: "Calculadora de consumo eléctrico Costa Rica | Consumo CR",
    });
    expect(homeMetadata.description).toBe(
      "Calculá cuánto gastan tus electrodomésticos en electricidad, conocé su consumo mensual en kWh y descubrí cuánto dinero podés ahorrar en colones.",
    );
    expect(homeMetadata.alternates?.canonical).toBe(ORIGIN);
  });

  test("no two pages share a title or a description", async () => {
    const pages = [
      homeMetadata,
      ...(await Promise.all(
        APPLIANCE_PAGES.map((page) =>
          generateMetadata({ params: Promise.resolve({ slug: page.slug }) }),
        ),
      )),
    ];
    const titles = pages.map((meta) => JSON.stringify(meta.title));
    const descriptions = pages.map((meta) => meta.description);
    expect(new Set(titles).size).toBe(pages.length);
    expect(new Set(descriptions).size).toBe(pages.length);
  });

  test("carries the content and valid JSON-LD in its static HTML", () => {
    const markup = renderToString(<Home />);
    const script = markup.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    );
    const graph = JSON.parse(script?.[1] ?? "")["@graph"] as {
      "@type": string;
    }[];

    expect(graph.map((node) => node["@type"])).toEqual([
      "WebSite",
      "WebApplication",
      "FAQPage",
    ]);
    for (const text of [
      "¿Cuánto cuesta un kWh en Costa Rica?",
      "Cuánto consumen los electrodomésticos de la casa",
      "Preguntas frecuentes",
      "RE-0072-IE-2025",
    ]) {
      expect(markup).toContain(text);
    }
  });
});

test("JSON-LD cannot close its own script tag", () => {
  const serialized = serializeJsonLd({ name: "</script><script>alert(1)" });
  expect(serialized).not.toContain("<");
  expect(JSON.parse(serialized)).toEqual({
    name: "</script><script>alert(1)",
  });
});
