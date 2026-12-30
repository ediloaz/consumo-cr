import { APPLIANCE_PAGES } from "@/data/content/appliance-pages";
import { HOME_COPY } from "@/data/content/home";
import type { ContentText, HomeText } from "@/data/content/types";
import { describe, expect, test } from "vitest";
import {
  contentContext,
  homeContext,
  referenceRows,
  resolveText,
  scenarioMap,
  tariffSummaries,
} from "./figures";

// es-CR groups thousands with a non-breaking space (D-03).
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

function pageTexts(index: number): string[] {
  const page = APPLIANCE_PAGES[index];
  if (!page) return [];
  const context = contentContext(scenarioMap(page.examples.scenarios));
  const text = (value: ContentText) => resolveText(value, context);
  return [
    text(page.lead),
    text(page.examples.intro),
    ...page.usage.paragraphs.map(text),
    ...page.factors.items.map((item) => text(item.text)),
    ...page.tips.items.map((item) => text(item.text)),
    ...page.faqs.flatMap((faq) => [faq.question, text(faq.answer)]),
  ];
}

function homeTexts(): string[] {
  const context = homeContext(HOME_COPY.scenarios);
  const text = (value: HomeText) => resolveText(value, context);
  return [
    ...HOME_COPY.steps.items.map((item) => text(item.text)),
    ...HOME_COPY.watts.paragraphs.map(text),
    text(HOME_COPY.watts.example),
    text(HOME_COPY.watts.billing),
    ...HOME_COPY.price.paragraphs.map(text),
    text(HOME_COPY.reference.intro),
    HOME_COPY.reference.outro,
    ...HOME_COPY.tips.items.map((item) => text(item.text)),
    ...HOME_COPY.faqs.flatMap((faq) => [faq.question, text(faq.answer)]),
  ];
}

const ALL_PAGES = [
  ...APPLIANCE_PAGES.map((page, index) => ({
    name: page.name,
    texts: pageTexts(index),
  })),
  { name: "", texts: homeTexts() },
];

describe("content copy", () => {
  test("no paragraph appears twice, on the same page or across pages", () => {
    const all = ALL_PAGES.flatMap((page) => page.texts);
    expect(new Set(all).size).toBe(all.length);
  });

  test("no paragraph is another page's with the appliance name swapped", () => {
    const neutral = ALL_PAGES.flatMap(({ name, texts }) =>
      texts.map((text) =>
        name ? text.replaceAll(name.toLowerCase(), "<equipo>") : text,
      ),
    );
    expect(new Set(neutral).size).toBe(neutral.length);
  });

  test("every figure is filled in", () => {
    for (const text of ALL_PAGES.flatMap((page) => page.texts)) {
      expect(text).not.toMatch(/NaN|Infinity|undefined|\s{2}|\s[,.]/);
    }
  });

  test("headings, titles and descriptions are unique", () => {
    const values = APPLIANCE_PAGES.flatMap((page) => [
      page.title,
      page.description,
      page.heading,
      page.examples.heading,
      page.usage.heading,
      page.factors.heading,
      page.tips.heading,
    ]);
    expect(new Set(values).size).toBe(values.length);
  });

  test("scenario ids are unique within each page", () => {
    for (const page of APPLIANCE_PAGES) {
      const ids = page.examples.scenarios.map((scenario) => scenario.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  test("an unknown scenario id fails the build instead of printing a hole", () => {
    expect(() => contentContext({}).scenario("missing")).toThrow();
  });
});

describe("figures", () => {
  test("price the content with the calculator's engine and default tariff", () => {
    const air = APPLIANCE_PAGES[0];
    const context = contentContext(scenarioMap(air?.examples.scenarios ?? []));
    const night = context.scenario("night");
    // The calculator's default: ICE, on top of a typical 250 kWh home.
    expect(plain(night.monthlyCost)).toBe("₡26 974");
    expect(plain(night.monthlyKwh)).toBe("240 kWh");
    expect(plain(night.power)).toBe("1 000 W");
    expect(night.dailyTime).toBe("8\u00a0h");
    expect(context.distributor).toBe("ICE");
  });

  test("summarise every distributor for a typical home", () => {
    const summaries = tariffSummaries();
    expect(summaries).toHaveLength(8);
    const ice = summaries.find((item) => item.distributor.id === "ice");
    expect(ice?.bill).toBeCloseTo(18617.03, 2);
    expect(ice?.averagePerKwh).toBeCloseTo(74.47, 2);
  });

  test("the home quotes the cheapest and dearest average", () => {
    const { averageRange, topConsumers } = homeContext(HOME_COPY.scenarios);
    expect(averageRange.min.name).toBe("Coopealfaroruiz");
    expect(averageRange.max.name).toBe("Coopesantos");
    expect(topConsumers).toHaveLength(3);
  });

  test("the reference table lists the catalog by consumption, custom left out", () => {
    const rows = referenceRows();
    expect(rows).toHaveLength(18);
    expect(rows.some((row) => row.slug === "personalizado")).toBe(false);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1]?.result.monthlyKwh).toBeGreaterThanOrEqual(
        rows[i]?.result.monthlyKwh ?? 0,
      );
    }
    expect(rows.filter((row) => row.path)).toHaveLength(7);
  });
});
