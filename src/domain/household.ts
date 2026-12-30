import type { HouseholdEntry, HouseholdItem, HouseholdSummary } from "./types";
import { calculateUsage } from "./usage";

/** Totals, per-item share and ranking of a household at one common ₡/kWh rate. */
export function summarizeHousehold(
  items: readonly HouseholdItem[],
  pricePerKwh: number,
): HouseholdSummary {
  const results = items.map((item) => ({
    item,
    result: calculateUsage(item.usage, pricePerKwh),
  }));
  const monthlyKwh = results.reduce(
    (sum, { result }) => sum + result.monthlyKwh,
    0,
  );
  const monthlyCost = results.reduce(
    (sum, { result }) => sum + result.monthlyCost,
    0,
  );

  // Array#sort is stable: equal consumers keep the order they were added in.
  const entries: HouseholdEntry[] = results
    .map(({ item, result }) => ({
      item,
      result,
      share: monthlyKwh > 0 ? (result.monthlyKwh / monthlyKwh) * 100 : 0,
    }))
    .sort((a, b) => b.result.monthlyKwh - a.result.monthlyKwh);

  const first = entries[0];
  return {
    entries,
    monthlyKwh,
    monthlyCost,
    yearlyCost: results.reduce((sum, { result }) => sum + result.yearlyCost, 0),
    topEntry: first && first.result.monthlyKwh > 0 ? first : null,
  };
}
