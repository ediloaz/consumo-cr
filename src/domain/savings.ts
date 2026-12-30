import { calculateApplianceCost } from "./tariff";
import type { SavingsResult, SavingsTarget, Tariff, UsageInput } from "./types";
import { dailyHoursOf, nonNegative } from "./usage";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function proposedUsage(usage: UsageInput, target: SavingsTarget): UsageInput {
  if (target.mode === "percent") {
    const keep = 1 - clamp(nonNegative(target.percent), 0, 100) / 100;
    return usage.mode === "power"
      ? {
          ...usage,
          hours: dailyHoursOf(usage.hours, usage.minutes) * keep,
          minutes: 0,
        }
      : { ...usage, monthlyKwh: nonNegative(usage.monthlyKwh) * keep };
  }
  // A new running time has no meaning for a label figure: nothing changes.
  if (usage.mode !== "power") return usage;
  const current = dailyHoursOf(usage.hours, usage.minutes);
  const hours = clamp(dailyHoursOf(target.hours, target.minutes), 0, current);
  return { ...usage, hours, minutes: 0 };
}

/**
 * Compares the current usage with a reduced one. The target is clamped to
 * [0, current use], so the saving never exceeds the original consumption.
 * Both are billed on the same `baseKwh`, so the saving is how much the bill
 * goes down: bill(before) − bill(after).
 */
export function simulateSavings(
  usage: UsageInput,
  target: SavingsTarget,
  tariff: Tariff,
  baseKwh = 0,
): SavingsResult {
  const current = calculateApplianceCost(usage, tariff, baseKwh);
  const proposed = calculateApplianceCost(
    proposedUsage(usage, target),
    tariff,
    baseKwh,
  );
  const monthlyKwhSaved = Math.max(current.monthlyKwh - proposed.monthlyKwh, 0);
  const monthlySaving = Math.max(current.monthlyCost - proposed.monthlyCost, 0);
  return {
    current,
    proposed,
    monthlySaving,
    yearlySaving: Math.max(current.yearlyCost - proposed.yearlyCost, 0),
    monthlyKwhSaved,
    percent:
      current.monthlyKwh > 0 ? (monthlyKwhSaved / current.monthlyKwh) * 100 : 0,
  };
}
