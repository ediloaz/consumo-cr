import { DEFAULT_APPLIANCE_SLUG, getAppliance } from "@/data/appliances";
import { DEFAULT_DISTRIBUTOR_ID, getDistributor } from "@/data/tariffs";
import { DEFAULT_TARIFF_CHOICE } from "./tariff";
import type {
  Appliance,
  ApplianceConfig,
  SavingsTarget,
  TariffChoice,
  UsageInput,
  UsageMode,
} from "./types";
import { dailyHoursOf } from "./usage";
import {
  validatePricePerKwh,
  validateUsage,
  type UsageDraft,
  type UsageField,
} from "./validation";

/**
 * Query parameters of one shared appliance, short on purpose:
 * `?a=ventilador&w=300&r=120`. Values that match the appliance defaults are
 * left out, so the starting configuration has no query at all.
 */
export const SHARE_PARAMS = {
  appliance: "a",
  mode: "m",
  watts: "w",
  quantity: "q",
  hours: "h",
  minutes: "n",
  daysPerMonth: "d",
  monthlyKwh: "k",
  /** Distributor id; without it, a `t` rate or the default distributor. */
  distributor: "e",
  /** A flat ₡/kWh rate ("Otra"). */
  pricePerKwh: "t",
  /** Minutes taken off the daily use, or the percent cut in label mode. */
  reduction: "r",
} as const;

const MODE_VALUES: Record<UsageMode, string> = { power: "p", monthlyKwh: "k" };

const FIELDS_OF: Record<UsageMode, readonly UsageField[]> = {
  power: ["watts", "quantity", "hours", "minutes", "daysPerMonth"],
  monthlyKwh: ["monthlyKwh", "quantity"],
};

/** Longest value worth reading (slugs included); anything longer is not a real setting. */
const MAX_VALUE_LENGTH = 40;

/** What the parser needs: `URLSearchParams` and Next's read-only version fit. */
export interface ParamSource {
  getAll(name: string): string[];
}

function applianceOr(slug: string): Appliance {
  const appliance = getAppliance(slug) ?? getAppliance(DEFAULT_APPLIANCE_SLUG);
  if (!appliance) throw new Error("The default appliance is missing.");
  return appliance;
}

function fieldsOf(usage: UsageInput): Partial<Record<UsageField, number>> {
  return usage.mode === "power"
    ? {
        watts: usage.watts,
        quantity: usage.quantity,
        hours: usage.hours,
        minutes: usage.minutes,
        daysPerMonth: usage.daysPerMonth,
      }
    : { monthlyKwh: usage.monthlyKwh, quantity: usage.quantity };
}

function draftOf(
  mode: UsageMode,
  values: Partial<Record<UsageField, string | number>>,
): UsageDraft {
  const value = (field: UsageField) => values[field] ?? "";
  return mode === "power"
    ? {
        mode,
        watts: value("watts"),
        quantity: value("quantity"),
        hours: value("hours"),
        minutes: value("minutes"),
        daysPerMonth: value("daysPerMonth"),
      }
    : { mode, monthlyKwh: value("monthlyKwh"), quantity: value("quantity") };
}

/**
 * Usage from the query: every value that is missing or wrong takes the
 * appliance default. A switched mode has no defaults of its own, so it needs
 * all of its values; otherwise the appliance stays in its default mode.
 */
function usageOf(
  appliance: Appliance,
  mode: UsageMode,
  read: (field: UsageField) => string | null,
): UsageInput {
  const defaults = appliance.defaults;
  const fields = FIELDS_OF[mode];
  const given = Object.fromEntries(
    fields.flatMap((field) => {
      const value = read(field);
      return value === null ? [] : [[field, value]];
    }),
  ) as Partial<Record<UsageField, string>>;

  if (mode !== defaults.mode) {
    const switched = validateUsage(draftOf(mode, given));
    return switched.ok
      ? switched.value
      : usageOf(appliance, defaults.mode, read);
  }

  const values = { ...fieldsOf(defaults), ...given };
  const first = validateUsage(draftOf(mode, values));
  if (first.ok) return first.value;
  // Wrong values go back to their default, once; a pair that still does not
  // fit (hours plus minutes past a day) leaves the defaults as they are.
  for (const field of Object.keys(first.errors) as UsageField[]) {
    values[field] = fieldsOf(defaults)[field] ?? "";
  }
  const second = validateUsage(draftOf(mode, values));
  return second.ok ? second.value : defaults;
}

/**
 * A known distributor wins; otherwise a valid rate is a flat one (links
 * shared before distributors existed carry only that); otherwise the default.
 */
function tariffOf(
  distributorId: string | null,
  pricePerKwh: string | null,
): TariffChoice {
  if (distributorId && getDistributor(distributorId))
    return { kind: "distributor", distributorId };
  const price = validatePricePerKwh(pricePerKwh ?? "");
  return price.ok
    ? { kind: "flat", pricePerKwh: price.value }
    : DEFAULT_TARIFF_CHOICE;
}

function dailyMinutesOf(usage: UsageInput): number {
  return usage.mode === "power"
    ? dailyHoursOf(usage.hours, usage.minutes) * 60
    : 0;
}

function targetOf(usage: UsageInput, reduction: number): SavingsTarget | null {
  if (usage.mode === "monthlyKwh") {
    return reduction <= 100 ? { mode: "percent", percent: reduction } : null;
  }
  const current = dailyMinutesOf(usage);
  if (reduction > current) return null;
  const newMinutes = current - reduction;
  const hours = Math.floor(newMinutes / 60);
  return { mode: "time", hours, minutes: newMinutes - hours * 60 };
}

/**
 * Reads a shared appliance from the query string. It never throws: an unknown
 * appliance is `fallbackSlug`, a wrong or repeated value takes its default and
 * a reduction out of range is left to the calculator's suggestion. Without any
 * share parameter (or without a source) it returns `null`.
 */
export function parseShareParams(
  source: ParamSource | null,
  fallbackSlug: string = DEFAULT_APPLIANCE_SLUG,
): ApplianceConfig | null {
  if (!source) return null;
  const names = Object.values(SHARE_PARAMS);
  if (!names.some((name) => source.getAll(name).length > 0)) return null;

  // A repeated key is ambiguous, so it counts as missing.
  const single = (name: string): string | null => {
    const values = source.getAll(name);
    const value = values.length === 1 ? values[0]?.trim() : undefined;
    return value && value.length <= MAX_VALUE_LENGTH ? value : null;
  };

  const appliance = applianceOr(
    getAppliance(single(SHARE_PARAMS.appliance) ?? "")?.slug ?? fallbackSlug,
  );
  const modeValue = single(SHARE_PARAMS.mode);
  const mode =
    (Object.keys(MODE_VALUES) as UsageMode[]).find(
      (key) => MODE_VALUES[key] === modeValue,
    ) ?? appliance.defaults.mode;
  const usage = usageOf(appliance, mode, (field) =>
    single(SHARE_PARAMS[field]),
  );

  const reduction = validatePricePerKwh(single(SHARE_PARAMS.reduction) ?? "");
  const savingsTarget = reduction.ok ? targetOf(usage, reduction.value) : null;

  return {
    applianceSlug: appliance.slug,
    usage,
    tariff: tariffOf(
      single(SHARE_PARAMS.distributor),
      single(SHARE_PARAMS.pricePerKwh),
    ),
    ...(savingsTarget ? { savingsTarget } : {}),
  };
}

/** Up to 2 decimals with a dot, e.g. `7.5`: short and safe in a URL. */
function paramNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function reductionOf(
  usage: UsageInput,
  target: SavingsTarget | undefined,
): number | null {
  if (!target) return null;
  if (target.mode === "percent")
    return usage.mode === "monthlyKwh" ? target.percent : null;
  if (usage.mode !== "power") return null;
  const current = dailyMinutesOf(usage);
  const proposed = target.hours * 60 + target.minutes;
  return Math.max(current - Math.min(proposed, current), 0);
}

/**
 * The query string of one appliance, without `?`; `""` for its starting
 * configuration. `fallbackSlug` is the appliance the page opens with: it is
 * left out of the query, so it must match the `parseShareParams` call that
 * reads the link back.
 */
export function serializeShareParams(
  config: ApplianceConfig,
  fallbackSlug: string = DEFAULT_APPLIANCE_SLUG,
): string {
  const appliance = applianceOr(config.applianceSlug);
  const { usage } = config;
  const defaults = fieldsOf(appliance.defaults);
  const switched = usage.mode !== appliance.defaults.mode;
  const entries: [string, string][] = [];

  if (appliance.slug !== fallbackSlug)
    entries.push([SHARE_PARAMS.appliance, appliance.slug]);
  if (switched) entries.push([SHARE_PARAMS.mode, MODE_VALUES[usage.mode]]);
  const values = fieldsOf(usage);
  for (const field of FIELDS_OF[usage.mode]) {
    const value = values[field];
    if (value !== undefined && (switched || value !== defaults[field]))
      entries.push([SHARE_PARAMS[field], paramNumber(value)]);
  }
  const { tariff } = config;
  if (tariff.kind === "flat")
    entries.push([SHARE_PARAMS.pricePerKwh, paramNumber(tariff.pricePerKwh)]);
  else if (tariff.distributorId !== DEFAULT_DISTRIBUTOR_ID)
    entries.push([SHARE_PARAMS.distributor, tariff.distributorId]);
  const reduction = reductionOf(usage, config.savingsTarget);
  if (reduction !== null)
    entries.push([SHARE_PARAMS.reduction, paramNumber(reduction)]);

  return entries
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");
}
