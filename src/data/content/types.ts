import type { UsageInput } from "@/domain/types";

/** Figures of one scenario, already computed by the engine and formatted. */
export interface ScenarioFigures {
  /** Inputs, as the copy quotes them: "1000 W", "8 h", "15 días al mes". */
  power: string;
  dailyTime: string;
  days: string;
  dailyKwh: string;
  monthlyKwh: string;
  monthlyCost: string;
  yearlyCost: string;
}

/**
 * What a text can quote. Every figure comes from the engine at build time, so
 * the copy never carries a number that the tariff or the catalog can change.
 */
export interface ContentContext {
  /** Name of the distributor the figures are billed with, e.g. "ICE". */
  distributor: string;
  /** Monthly kWh of the typical home the figures are billed on top of. */
  baseKwh: string;
  scenario(id: string): ScenarioFigures;
  /** How much more `id` costs than `cheaperId`, per month and per year. */
  difference(
    id: string,
    cheaperId: string,
  ): { monthlyCost: string; yearlyCost: string };
  /** How many times the energy of `id` fits the energy of `smallerId`, rounded. */
  times(id: string, smallerId: string): string;
}

/** Plain copy, or copy that quotes computed figures. */
export type ContentText = string | ((context: ContentContext) => string);

/** A distributor named next to a figure, e.g. "₡63,74 (Coopealfaroruiz)". */
export interface NamedFigure {
  name: string;
  value: string;
}

/** What the home copy can quote, on top of its own scenarios. */
export interface HomeContext extends ContentContext {
  /** Average ₡/kWh of the typical home, cheapest and dearest distributor. */
  averageRange: { min: NamedFigure; max: NamedFigure };
  /** Every distributor in words, in the order the calculator lists them. */
  distributorList: string;
  /** Last day of the schedule in force, in words. */
  validTo: string;
  /** The three catalog appliances with the highest typical monthly consumption. */
  topConsumers: readonly { name: string; monthlyKwh: string }[];
}

export type HomeText = string | ((context: HomeContext) => string);

export interface HomeFaq {
  question: string;
  answer: HomeText;
}

/** One way of using the appliance, priced in the examples table. */
export interface ContentScenario {
  id: string;
  /** The situation, in words: the figures come from `usage`. */
  label: string;
  usage: UsageInput;
}

export interface ContentFaq {
  question: string;
  answer: ContentText;
}

export interface ContentPoint {
  title: string;
  text: ContentText;
}

/** The copy of one `/consumo/[slug]` page. */
export interface AppliancePage {
  slug: string;
  /** Catalog appliance the calculator opens with. */
  applianceSlug: string;
  /** Short name for links and breadcrumbs, e.g. "Aire acondicionado". */
  name: string;
  /** Title without the site name; the layout appends it. */
  title: string;
  description: string;
  heading: string;
  lead: ContentText;
  examples: {
    heading: string;
    intro: ContentText;
    /** The first one is the usual use: it is the one compared across distributors. */
    scenarios: readonly ContentScenario[];
  };
  usage: { heading: string; paragraphs: readonly ContentText[] };
  factors: { heading: string; items: readonly ContentPoint[] };
  tips: { heading: string; items: readonly ContentPoint[] };
  faqs: readonly ContentFaq[];
}
