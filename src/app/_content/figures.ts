import { formatDuration, formatNumber } from "@/components/calculator/display";
import { usageSummary } from "@/components/calculator/results-panel";
import { APPLIANCES } from "@/data/appliances";
import {
  appliancePagePath,
  APPLIANCE_PAGES,
} from "@/data/content/appliance-pages";
import type {
  ContentContext,
  ContentScenario,
  HomeContext,
  ScenarioFigures,
} from "@/data/content/types";
import {
  DEFAULT_DISTRIBUTOR_ID,
  DISTRIBUTORS,
  getDistributor,
  TYPICAL_HOUSEHOLD_KWH,
  type Distributor,
} from "@/data/tariffs";
import {
  formatCrc,
  formatDate,
  formatKwh,
  formatPricePerKwh,
} from "@/domain/format";
import { calculateApplianceCost, calculateBill } from "@/domain/tariff";
import type { BlockTariff, UsageInput, UsageResult } from "@/domain/types";
import { dailyHoursOf } from "@/domain/usage";

/*
 * Every figure of the content pages, computed at build time with the same
 * engine as the calculator: the default distributor, on top of the typical
 * household, so the copy and the calculator always agree.
 */

/** The distributor the content is priced with: the calculator's default. */
export function referenceDistributor(): Distributor {
  const distributor = getDistributor(DEFAULT_DISTRIBUTOR_ID);
  if (!distributor) throw new Error("The default distributor is missing.");
  return distributor;
}

/** What `usage` adds to the bill of a typical home. */
export function priceUsage(
  usage: UsageInput,
  tariff: BlockTariff = referenceDistributor().tariff,
): UsageResult {
  return calculateApplianceCost(usage, tariff, TYPICAL_HOUSEHOLD_KWH);
}

function days(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? "dÃ­a" : "dÃ­as"} al mes`;
}

export function scenarioFigures(usage: UsageInput): ScenarioFigures {
  const result = priceUsage(usage);
  const isPower = usage.mode === "power";
  return {
    power: isPower ? `${formatNumber(usage.watts)}\u00a0W` : "",
    dailyTime: isPower
      ? formatDuration(dailyHoursOf(usage.hours, usage.minutes) * 60)
      : "",
    days: isPower ? days(usage.daysPerMonth) : "",
    dailyKwh: formatKwh(result.dailyKwh),
    monthlyKwh: formatKwh(result.monthlyKwh),
    monthlyCost: formatCrc(result.monthlyCost),
    yearlyCost: formatCrc(result.yearlyCost),
  };
}

/** A row of an examples table. */
export interface ScenarioRow {
  id: string;
  label: string;
  /** "1000 W Â· 8 h al dÃ­a Â· 30 dÃ­as al mes" */
  usage: string;
  result: UsageResult;
}

export function scenarioRows(
  scenarios: readonly ContentScenario[],
): ScenarioRow[] {
  return scenarios.map((scenario) => ({
    id: scenario.id,
    label: scenario.label,
    usage: usageSummary(scenario.usage),
    result: priceUsage(scenario.usage),
  }));
}

/** The context the copy of a page quotes, over that page's own scenarios. */
export function contentContext(
  scenarios: Readonly<Record<string, UsageInput>>,
): ContentContext {
  const usageOf = (id: string): UsageInput => {
    const usage = scenarios[id];
    if (!usage) throw new Error(`Unknown content scenario "${id}".`);
    return usage;
  };
  const resultOf = (id: string) => priceUsage(usageOf(id));
  return {
    distributor: referenceDistributor().name,
    baseKwh: formatKwh(TYPICAL_HOUSEHOLD_KWH),
    scenario: (id) => scenarioFigures(usageOf(id)),
    difference: (id, cheaperId) => {
      const more = resultOf(id);
      const less = resultOf(cheaperId);
      return {
        monthlyCost: formatCrc(more.monthlyCost - less.monthlyCost),
        yearlyCost: formatCrc(more.yearlyCost - less.yearlyCost),
      };
    },
    times: (id, smallerId) =>
      formatNumber(
        Math.round(
          (resultOf(id).monthlyKwh / resultOf(smallerId).monthlyKwh) * 10,
        ) / 10,
      ),
  };
}

export function scenarioMap(
  scenarios: readonly ContentScenario[],
): Record<string, UsageInput> {
  return Object.fromEntries(scenarios.map(({ id, usage }) => [id, usage]));
}

/** The copy as it is read: plain text, or text with its figures filled in. */
export function resolveText<Context extends ContentContext>(
  text: string | ((context: Context) => string),
  context: Context,
): string {
  return typeof text === "string" ? text : text(context);
}

/** One distributor priced for a typical home. */
export interface TariffSummary {
  distributor: Distributor;
  /** Energy bill of the typical home. */
  bill: number;
  averagePerKwh: number;
  /** What 100 kWh more add to that bill, block changes included. */
  next100Kwh: number;
}

const EXTRA_KWH = 100;

export function tariffSummaries(): TariffSummary[] {
  return DISTRIBUTORS.map((distributor) => {
    const bill = calculateBill(TYPICAL_HOUSEHOLD_KWH, distributor.tariff);
    return {
      distributor,
      bill,
      averagePerKwh: bill / TYPICAL_HOUSEHOLD_KWH,
      next100Kwh:
        calculateBill(TYPICAL_HOUSEHOLD_KWH + EXTRA_KWH, distributor.tariff) -
        bill,
    };
  });
}

/** The same usage priced with every distributor, in the calculator's order. */
export function distributorCosts(
  usage: UsageInput,
): { distributor: Distributor; monthlyCost: number }[] {
  return DISTRIBUTORS.map((distributor) => ({
    distributor,
    monthlyCost: priceUsage(usage, distributor.tariff).monthlyCost,
  }));
}

/** A catalog appliance with its default use, for the home reference table. */
export interface ReferenceRow {
  slug: string;
  name: string;
  usage: string;
  /** Its content page, when it has one. */
  path: string | null;
  result: UsageResult;
}

/** Every catalog appliance but the custom one, highest consumption first. */
export function referenceRows(): ReferenceRow[] {
  const pages = new Map(
    APPLIANCE_PAGES.map((page) => [
      page.applianceSlug,
      appliancePagePath(page),
    ]),
  );
  return APPLIANCES.filter((appliance) => appliance.slug !== "personalizado")
    .map((appliance) => ({
      slug: appliance.slug,
      name: appliance.name,
      usage: usageSummary(appliance.defaults),
      path: pages.get(appliance.slug) ?? null,
      result: priceUsage(appliance.defaults),
    }))
    .sort((a, b) => b.result.monthlyKwh - a.result.monthlyKwh);
}

export function homeContext(
  scenarios: Readonly<Record<string, UsageInput>>,
): HomeContext {
  const summaries = tariffSummaries();
  const byAverage = [...summaries].sort(
    (a, b) => a.averagePerKwh - b.averagePerKwh,
  );
  const named = (summary: TariffSummary | undefined) => ({
    name: summary?.distributor.name ?? "",
    value: formatPricePerKwh(summary?.averagePerKwh ?? 0),
  });
  return {
    ...contentContext(scenarios),
    averageRange: {
      min: named(byAverage[0]),
      max: named(byAverage[byAverage.length - 1]),
    },
    distributorList: new Intl.ListFormat("es-CR", {
      type: "conjunction",
    }).format(DISTRIBUTORS.map((distributor) => distributor.name)),
    validTo: formatDate(referenceDistributor().validTo),
    topConsumers: referenceRows()
      .slice(0, 3)
      .map((row) => ({
        name: row.name,
        monthlyKwh: formatKwh(row.result.monthlyKwh),
      })),
  };
}
