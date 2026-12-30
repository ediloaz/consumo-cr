import { MONTHS_PER_YEAR } from "./limits";
import { calculateBill } from "./tariff";
import type {
  HouseholdEntry,
  HouseholdItem,
  HouseholdSummary,
  Tariff,
} from "./types";
import { calculateUsage } from "./usage";

/**
 * Totals, per-item share and ranking of a household on its common tariff.
 * The month costs the bill of the whole consumption, and each appliance pays
 * its share of that bill by the energy it uses, so the parts add up to the
 * total. A household that uses nothing costs nothing.
 */
export function summarizeHousehold(
  items: readonly HouseholdItem[],
  tariff: Tariff,
): HouseholdSummary {
  const monthlyKwh = items.reduce(
    (sum, item) => sum + calculateUsage(item.usage, 0).monthlyKwh,
    0,
  );
  const monthlyCost = monthlyKwh > 0 ? calculateBill(monthlyKwh, tariff) : 0;
  // A flat rate keeps its exact price; blocks give every kWh the bill average.
  const pricePerKwh =
    tariff.kind === "flat"
      ? tariff.pricePerKwh
      : monthlyKwh > 0
        ? monthlyCost / monthlyKwh
        : 0;

  // Array#sort is stable: equal consumers keep the order they were added in.
  const entries: HouseholdEntry[] = items
    .map((item) => {
      const result = calculateUsage(item.usage, pricePerKwh);
      return {
        item,
        result,
        share: monthlyKwh > 0 ? (result.monthlyKwh / monthlyKwh) * 100 : 0,
      };
    })
    .sort((a, b) => b.result.monthlyKwh - a.result.monthlyKwh);

  const first = entries[0];
  return {
    entries,
    monthlyKwh,
    monthlyCost,
    yearlyCost: monthlyCost * MONTHS_PER_YEAR,
    topEntry: first && first.result.monthlyKwh > 0 ? first : null,
  };
}
