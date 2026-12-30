/** Usage described as nominal power and daily running time. */
export interface PowerUsage {
  mode: "power";
  watts: number;
  quantity: number;
  hours: number;
  minutes: number;
  daysPerMonth: number;
}

/** Usage taken straight from the energy label, in kWh per month per unit. */
export interface MonthlyKwhUsage {
  mode: "monthlyKwh";
  monthlyKwh: number;
  quantity: number;
}

export type UsageInput = PowerUsage | MonthlyKwhUsage;

export type UsageMode = UsageInput["mode"];

/** Raw engine output: full precision, rounding belongs to the formatting layer. */
export interface UsageResult {
  dailyKwh: number;
  monthlyKwh: number;
  dailyCost: number;
  monthlyCost: number;
  yearlyCost: number;
  /** `null` in monthly kWh mode: without power there is no cost per hour. */
  hourlyCost: number | null;
}

export type SavingsTarget =
  /** New daily running time; only meaningful for power usage. */
  | { mode: "time"; hours: number; minutes: number }
  /** Reduction of the current consumption, from 0 to 100. */
  | { mode: "percent"; percent: number };

export interface SavingsResult {
  current: UsageResult;
  proposed: UsageResult;
  monthlySaving: number;
  yearlySaving: number;
  monthlyKwhSaved: number;
  /** Share of the current consumption saved, from 0 to 100. */
  percent: number;
}

/** One appliance as the calculator holds it: what a share link carries. */
export interface ApplianceConfig {
  applianceSlug: string;
  usage: UsageInput;
  pricePerKwh: number;
  /** Simulated reduction. When missing, the calculator suggests a quarter less. */
  savingsTarget?: SavingsTarget;
}

export interface HouseholdItem {
  id: string;
  applianceSlug: string;
  /** Display name, editable so a custom appliance can carry its own. */
  name: string;
  usage: UsageInput;
}

export interface HouseholdEntry {
  item: HouseholdItem;
  result: UsageResult;
  /** Share of the household monthly consumption, from 0 to 100. */
  share: number;
}

export interface HouseholdSummary {
  /** Sorted by monthly consumption, highest first. */
  entries: HouseholdEntry[];
  monthlyKwh: number;
  monthlyCost: number;
  yearlyCost: number;
  /** Highest consumer; `null` when the household is empty or uses nothing. */
  topEntry: HouseholdEntry | null;
}

/** Icon identifier; the UI maps it to an actual graphic. */
export type ApplianceIcon =
  | "air-conditioner"
  | "refrigerator"
  | "shower"
  | "air-fryer"
  | "fan"
  | "tv"
  | "desktop"
  | "laptop"
  | "washing-machine"
  | "dryer"
  | "microwave"
  | "stove"
  | "oven"
  | "coffee-maker"
  | "iron"
  | "light-bulb"
  | "router"
  | "game-console"
  | "plug";

export interface ReferenceSource {
  label: string;
  url: string;
}

export interface Appliance {
  slug: string;
  name: string;
  icon: ApplianceIcon;
  /** Editable starting point; every value is an estimate. */
  defaults: UsageInput;
  /** Used for minutes rather than hours: the savings slider steps in minutes. */
  shortUse: boolean;
  /** The compressor cycles, so nominal power is not a constant draw. */
  cyclingCompressor: boolean;
  source: ReferenceSource;
}
