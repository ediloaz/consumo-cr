import { DEFAULT_APPLIANCE_SLUG, getAppliance } from "@/data/appliances";
import {
  DEFAULT_DISTRIBUTOR_ID,
  getDistributor,
  type Distributor,
} from "@/data/tariffs";
import { DEFAULT_PRICE_PER_KWH } from "@/domain/limits";
import { simulateSavings } from "@/domain/savings";
import {
  calculateApplianceCost,
  costBase,
  DEFAULT_TARIFF_CHOICE,
  resolveTariff,
  tariffPosition,
  type TariffPosition,
} from "@/domain/tariff";
import type {
  Appliance,
  ApplianceConfig,
  CostBase,
  PowerUsage,
  SavingsResult,
  SavingsTarget,
  Tariff,
  TariffChoice,
  UsageInput,
  UsageMode,
  UsageResult,
} from "@/domain/types";
import { calculateUsage, dailyHoursOf } from "@/domain/usage";
import {
  validatePricePerKwh,
  validateUsage,
  type UsageDraft,
  type UsageErrors,
  type UsageField,
  type ValidationErrorCode,
} from "@/domain/validation";

/** What the calculator starts from, and what it reports back while editing. */
export type CalculatorConfig = ApplianceConfig;

export type FieldDrafts = Record<UsageField, string>;

/** Form state: the text of every field, as typed. */
export interface CalculatorState {
  applianceSlug: string;
  mode: UsageMode;
  fields: FieldDrafts;
  /** Chosen distributor, or `null` for "Otra" and its own rate. */
  distributorId: string | null;
  /** Text of the "Otra" rate; kept while a distributor is chosen. */
  price: string;
  /** Minutes taken off the daily use (power mode simulator). */
  cutMinutes: number;
  /** Share of the consumption taken off (label consumption simulator). */
  cutPercent: number;
}

export interface TimeSavings {
  mode: "time";
  currentMinutes: number;
  newMinutes: number;
  step: number;
}

export interface PercentSavings {
  mode: "percent";
  percent: number;
}

/** Where the appliance takes the bill: the base plus its own consumption. */
export interface BillPosition {
  totalKwh: number;
  block: TariffPosition;
}

export interface CalculatorView {
  appliance: Appliance;
  /** `null` for "Otra". */
  distributor: Distributor | null;
  base: CostBase;
  /** The block the appliance reaches; `null` with a flat rate or an error. */
  position: BillPosition | null;
  usage: UsageInput | null;
  errors: UsageErrors;
  priceError: ValidationErrorCode | null;
  result: UsageResult | null;
  savings: {
    control: TimeSavings | PercentSavings;
    result: SavingsResult;
  } | null;
  /** The valid configuration, or `null` while a field has an error. */
  config: CalculatorConfig | null;
}

const SUGGESTED_CUT = 0.25;
export const PERCENT_STEP = 5;
const SHORT_USE_STEP_MINUTES = 1;
const LONG_USE_STEP_MINUTES = 15;
/** Running time assumed to turn a label figure into an editable power. */
const LABEL_EQUIVALENT_HOURS = 8;
const LABEL_EQUIVALENT_DAYS = 30;

/** An unknown slug falls back to the home appliance. */
function applianceOf(slug: string): Appliance {
  const appliance = getAppliance(slug) ?? getAppliance(DEFAULT_APPLIANCE_SLUG);
  if (!appliance) throw new Error("The default appliance is missing.");
  return appliance;
}

/** A number as an es-CR field text: comma decimal, up to 2 decimals. */
export function toFieldText(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", ",");
}

/** A field text as a number, for sliders; anything unreadable is `null`. */
export function fieldNumber(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(value) ? value : null;
}

function monthlyKwhPerUnit(usage: PowerUsage): number {
  return calculateUsage({ ...usage, quantity: 1 }, 0).monthlyKwh;
}

function powerFields(usage: PowerUsage): Omit<FieldDrafts, "monthlyKwh"> {
  return {
    watts: toFieldText(usage.watts),
    quantity: toFieldText(usage.quantity),
    hours: toFieldText(usage.hours),
    minutes: toFieldText(usage.minutes),
    daysPerMonth: toFieldText(usage.daysPerMonth),
  };
}

/** Fills both modes, so switching mode never shows empty fields. */
function fieldsFor(appliance: Appliance, usage: UsageInput): FieldDrafts {
  if (usage.mode === "power") {
    return {
      ...powerFields(usage),
      monthlyKwh: toFieldText(monthlyKwhPerUnit(usage)),
    };
  }
  const power: PowerUsage =
    appliance.defaults.mode === "power"
      ? { ...appliance.defaults, quantity: usage.quantity }
      : {
          mode: "power",
          // The power that gives the same monthly kWh over a typical day.
          watts: Math.round(
            (usage.monthlyKwh * 1000) /
              (LABEL_EQUIVALENT_HOURS * LABEL_EQUIVALENT_DAYS),
          ),
          quantity: usage.quantity,
          hours: LABEL_EQUIVALENT_HOURS,
          minutes: 0,
          daysPerMonth: LABEL_EQUIVALENT_DAYS,
        };
  return { ...powerFields(power), monthlyKwh: toFieldText(usage.monthlyKwh) };
}

function stepFor(appliance: Appliance, currentMinutes: number): number {
  const base = appliance.shortUse
    ? SHORT_USE_STEP_MINUTES
    : LONG_USE_STEP_MINUTES;
  // Keep the current use reachable on the slider.
  return Number.isInteger(currentMinutes / base) ? base : 1;
}

function suggestedCut(appliance: Appliance, usage: UsageInput): number {
  if (usage.mode !== "power") return 0;
  const current = dailyHoursOf(usage.hours, usage.minutes) * 60;
  const step = stepFor(appliance, current);
  return Math.min(Math.round((current * SUGGESTED_CUT) / step) * step, current);
}

export function initialState(config: CalculatorConfig): CalculatorState {
  const appliance = applianceOf(config.applianceSlug);
  const { usage, savingsTarget, tariff } = config;
  const currentMinutes =
    usage.mode === "power" ? dailyHoursOf(usage.hours, usage.minutes) * 60 : 0;
  return {
    applianceSlug: appliance.slug,
    mode: usage.mode,
    fields: fieldsFor(appliance, usage),
    distributorId:
      tariff.kind === "distributor"
        ? (getDistributor(tariff.distributorId)?.id ?? DEFAULT_DISTRIBUTOR_ID)
        : null,
    price: toFieldText(
      tariff.kind === "flat" ? tariff.pricePerKwh : DEFAULT_PRICE_PER_KWH,
    ),
    cutMinutes:
      savingsTarget?.mode === "time"
        ? currentMinutes -
          dailyHoursOf(savingsTarget.hours, savingsTarget.minutes) * 60
        : suggestedCut(appliance, usage),
    cutPercent:
      savingsTarget?.mode === "percent"
        ? savingsTarget.percent
        : SUGGESTED_CUT * 100,
  };
}

/** Starting point of an appliance with the default distributor. */
export function configForAppliance(slug: string): CalculatorConfig {
  const appliance = applianceOf(slug);
  return {
    applianceSlug: appliance.slug,
    usage: appliance.defaults,
    tariff: DEFAULT_TARIFF_CHOICE,
  };
}

/** New appliance, with its own defaults; the tariff is shared, so it stays. */
export function selectAppliance(
  state: CalculatorState,
  slug: string,
): CalculatorState {
  return {
    ...initialState(configForAppliance(slug)),
    distributorId: state.distributorId,
    price: state.price,
  };
}

/** A distributor, or `null` for "Otra"; the typed rate stays for next time. */
export function setDistributor(
  state: CalculatorState,
  distributorId: string | null,
): CalculatorState {
  return {
    ...state,
    distributorId:
      distributorId === null
        ? null
        : (getDistributor(distributorId)?.id ?? null),
  };
}

/** Back to the defaults of the current appliance, keeping the tariff. */
export function resetAppliance(state: CalculatorState): CalculatorState {
  return selectAppliance(state, state.applianceSlug);
}

export function setField(
  state: CalculatorState,
  field: UsageField,
  text: string,
): CalculatorState {
  return { ...state, fields: { ...state.fields, [field]: text } };
}

/** Switching to label kWh carries over what the power fields consume now. */
export function setMode(
  state: CalculatorState,
  mode: UsageMode,
): CalculatorState {
  if (mode === state.mode) return state;
  if (mode === "monthlyKwh") {
    const current = validateUsage(draftOf({ ...state, mode: "power" }));
    if (current.ok && current.value.mode === "power") {
      return {
        ...setField(
          state,
          "monthlyKwh",
          toFieldText(monthlyKwhPerUnit(current.value)),
        ),
        mode,
      };
    }
  }
  return { ...state, mode };
}

/** The slider reports the new daily time; the state keeps the cut. */
export function setNewMinutes(
  state: CalculatorState,
  currentMinutes: number,
  newMinutes: number,
): CalculatorState {
  return { ...state, cutMinutes: currentMinutes - newMinutes };
}

export function setCutPercent(
  state: CalculatorState,
  percent: number,
): CalculatorState {
  return { ...state, cutPercent: percent };
}

function draftOf(state: CalculatorState): UsageDraft {
  const { fields } = state;
  return state.mode === "power"
    ? {
        mode: "power",
        watts: fields.watts,
        quantity: fields.quantity,
        hours: fields.hours,
        minutes: fields.minutes,
        daysPerMonth: fields.daysPerMonth,
      }
    : {
        mode: "monthlyKwh",
        monthlyKwh: fields.monthlyKwh,
        quantity: fields.quantity,
      };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function savingsFor(
  state: CalculatorState,
  appliance: Appliance,
  usage: UsageInput,
  tariff: Tariff,
  base: CostBase,
): NonNullable<CalculatorView["savings"]> {
  let control: TimeSavings | PercentSavings;
  if (usage.mode === "power") {
    const currentMinutes = dailyHoursOf(usage.hours, usage.minutes) * 60;
    control = {
      mode: "time",
      currentMinutes,
      newMinutes: currentMinutes - clamp(state.cutMinutes, 0, currentMinutes),
      step: stepFor(appliance, currentMinutes),
    };
  } else {
    control = { mode: "percent", percent: clamp(state.cutPercent, 0, 100) };
  }
  return {
    control,
    result: simulateSavings(usage, targetOf(control), tariff, base.kWh),
  };
}

function targetOf(control: TimeSavings | PercentSavings): SavingsTarget {
  if (control.mode === "percent")
    return { mode: "percent", percent: control.percent };
  const hours = Math.floor(control.newMinutes / 60);
  return { mode: "time", hours, minutes: control.newMinutes - hours * 60 };
}

/** What the calculator reports for `config` before any edit, savings included. */
export function completeConfig(
  config: CalculatorConfig,
): CalculatorConfig | null {
  return deriveView(initialState(config)).config;
}

function sameTarget(a?: SavingsTarget, b?: SavingsTarget): boolean {
  if (!a || !b) return a === b;
  if (a.mode === "percent")
    return b.mode === "percent" && a.percent === b.percent;
  return (
    b.mode === "time" && a.hours * 60 + a.minutes === b.hours * 60 + b.minutes
  );
}

/**
 * Leaves the simulated reduction out when it is the one the calculator
 * suggests anyway: a share link without it opens the same screen, shorter.
 */
export function withoutSuggestedSavings(
  config: CalculatorConfig,
): CalculatorConfig {
  const { savingsTarget, ...rest } = config;
  return sameTarget(savingsTarget, completeConfig(rest)?.savingsTarget)
    ? rest
    : config;
}

/**
 * Everything the UI shows, derived from the form state on every render. The
 * appliance is billed on `base`: the rest of Mi hogar or a typical home.
 */
export function deriveView(
  state: CalculatorState,
  base: CostBase = costBase(0),
): CalculatorView {
  const appliance = applianceOf(state.applianceSlug);
  const distributor =
    state.distributorId === null
      ? null
      : (getDistributor(state.distributorId) ?? null);
  const usage = validateUsage(draftOf(state));
  // The typed rate only matters, and can only be wrong, with "Otra".
  const price = distributor ? null : validatePricePerKwh(state.price);
  const errors = usage.ok ? {} : usage.errors;
  const priceError = price && !price.ok ? price.error : null;
  const empty = {
    appliance,
    distributor,
    base,
    position: null,
    errors,
    priceError,
    result: null,
    savings: null,
    config: null,
  };

  if (!usage.ok) return { ...empty, usage: null };
  if (price && !price.ok) return { ...empty, usage: usage.value };

  const choice: TariffChoice = distributor
    ? { kind: "distributor", distributorId: distributor.id }
    : { kind: "flat", pricePerKwh: price?.ok ? price.value : 0 };
  const tariff = resolveTariff(choice);
  const result = calculateApplianceCost(usage.value, tariff, base.kWh);
  const savings = savingsFor(state, appliance, usage.value, tariff, base);
  const totalKwh = base.kWh + result.monthlyKwh;
  return {
    appliance,
    distributor,
    base,
    position:
      tariff.kind === "blocks"
        ? { totalKwh, block: tariffPosition(totalKwh, tariff) }
        : null,
    usage: usage.value,
    errors,
    priceError,
    result,
    savings,
    config: {
      applianceSlug: appliance.slug,
      usage: usage.value,
      tariff: choice,
      savingsTarget: targetOf(savings.control),
    },
  };
}
