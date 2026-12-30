import { DAYS_PER_MONTH_FOR_LABEL, MONTHS_PER_YEAR } from "./limits";
import type { UsageInput, UsageResult } from "./types";

/**
 * Guard for unvalidated numbers: anything negative or non-finite counts as 0,
 * so the engine never hands NaN or Infinity to the UI.
 */
export function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function dailyHoursOf(hours: number, minutes: number): number {
  return nonNegative(hours) + nonNegative(minutes) / 60;
}

/** Energy and cost of one usage at the given ₡/kWh rate, at full precision. */
export function calculateUsage(
  usage: UsageInput,
  pricePerKwh: number,
): UsageResult {
  const price = nonNegative(pricePerKwh);
  const quantity = nonNegative(usage.quantity);

  let dailyKwh: number;
  let monthlyKwh: number;
  let hourlyCost: number | null;

  if (usage.mode === "power") {
    const kilowatts = (nonNegative(usage.watts) / 1000) * quantity;
    dailyKwh = kilowatts * dailyHoursOf(usage.hours, usage.minutes);
    monthlyKwh = dailyKwh * nonNegative(usage.daysPerMonth);
    hourlyCost = kilowatts * price;
  } else {
    monthlyKwh = nonNegative(usage.monthlyKwh) * quantity;
    dailyKwh = monthlyKwh / DAYS_PER_MONTH_FOR_LABEL;
    hourlyCost = null;
  }

  const monthlyCost = monthlyKwh * price;
  return {
    dailyKwh,
    monthlyKwh,
    dailyCost: dailyKwh * price,
    monthlyCost,
    yearlyCost: monthlyCost * MONTHS_PER_YEAR,
    hourlyCost,
  };
}
