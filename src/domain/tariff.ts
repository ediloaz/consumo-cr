import {
  DEFAULT_DISTRIBUTOR_ID,
  getDistributor,
  TYPICAL_HOUSEHOLD_KWH,
} from "@/data/tariffs";
import type {
  BlockTariff,
  CostBase,
  Tariff,
  TariffBlock,
  TariffChoice,
  UsageInput,
  UsageResult,
} from "./types";
import { calculateUsage, nonNegative } from "./usage";

/** The block a monthly consumption ends in. */
export interface TariffPosition {
  index: number;
  /** First kWh of the block as the schedule names it: 0, 141, 196… */
  fromKwh: number;
  /** Last kWh of the block; `null` for the open "y más" block. */
  upToKwh: number | null;
  /** ₡ of each kWh in the block; 0 inside a minimum charge. */
  pricePerKwh: number;
}

function endIndex(kWh: number, blocks: readonly TariffBlock[]): number {
  const index = blocks.findIndex(
    (block) => block.upToKwh === null || kWh <= block.upToKwh,
  );
  return index === -1 ? blocks.length - 1 : index;
}

/**
 * The energy bill of one month, at full precision. With blocks, every kWh pays
 * the price of the block it falls in, and the month pays one fixed charge: the
 * one of the block where it ends (or the last one below it, which is how a
 * 0-30 kWh minimum charge applies to every month). Taxes and other charges of
 * the bill are left out.
 */
export function calculateBill(monthlyKwh: number, tariff: Tariff): number {
  const kWh = nonNegative(monthlyKwh);
  if (tariff.kind === "flat") return kWh * nonNegative(tariff.pricePerKwh);

  let energy = 0;
  let fixedCharge = 0;
  let lower = 0;
  for (const block of tariff.blocks.slice(
    0,
    endIndex(kWh, tariff.blocks) + 1,
  )) {
    const upper = block.upToKwh === null ? kWh : Math.min(kWh, block.upToKwh);
    energy += Math.max(upper - lower, 0) * nonNegative(block.pricePerKwh ?? 0);
    if (block.fixedCharge !== undefined)
      fixedCharge = nonNegative(block.fixedCharge);
    lower = block.upToKwh ?? lower;
  }
  return fixedCharge + energy;
}

/** Where a monthly consumption ends: the block its last kWh is billed in. */
export function tariffPosition(
  monthlyKwh: number,
  tariff: BlockTariff,
): TariffPosition {
  const index = endIndex(nonNegative(monthlyKwh), tariff.blocks);
  const block = tariff.blocks[index];
  const previous = index > 0 ? tariff.blocks[index - 1]?.upToKwh : null;
  return {
    index,
    fromKwh: previous == null ? 0 : previous + 1,
    upToKwh: block?.upToKwh ?? null,
    pricePerKwh: nonNegative(block?.pricePerKwh ?? 0),
  };
}

/**
 * What one appliance adds to the bill of a home that already uses `baseKwh`:
 * bill(base + appliance) − bill(base). Day and hour costs use the resulting
 * ₡/kWh, so they stay consistent with the month. A flat rate is the plain
 * formula, whatever the base.
 */
export function calculateApplianceCost(
  usage: UsageInput,
  tariff: Tariff,
  baseKwh = 0,
): UsageResult {
  if (tariff.kind === "flat") return calculateUsage(usage, tariff.pricePerKwh);
  const base = nonNegative(baseKwh);
  const { monthlyKwh } = calculateUsage(usage, 0);
  const pricePerKwh =
    monthlyKwh > 0
      ? (calculateBill(base + monthlyKwh, tariff) -
          calculateBill(base, tariff)) /
        monthlyKwh
      : tariffPosition(base, tariff).pricePerKwh;
  return calculateUsage(usage, pricePerKwh);
}

/**
 * The base an appliance is billed on: the rest of Mi hogar, or the typical
 * household when there is nothing else, so it never pays a whole minimum
 * charge by itself.
 */
export function costBase(restOfHouseholdKwh: number): CostBase {
  const rest = nonNegative(restOfHouseholdKwh);
  return rest > 0
    ? { kWh: rest, fromHousehold: true }
    : { kWh: TYPICAL_HOUSEHOLD_KWH, fromHousehold: false };
}

export const DEFAULT_TARIFF_CHOICE: TariffChoice = {
  kind: "distributor",
  distributorId: DEFAULT_DISTRIBUTOR_ID,
};

/** The tariff behind a choice; an unknown distributor is the default one. */
export function resolveTariff(choice: TariffChoice): Tariff {
  if (choice.kind === "flat") return choice;
  const distributor =
    getDistributor(choice.distributorId) ??
    getDistributor(DEFAULT_DISTRIBUTOR_ID);
  if (!distributor) throw new Error("The default distributor is missing.");
  return distributor.tariff;
}

export function sameTariffChoice(a: TariffChoice, b: TariffChoice): boolean {
  if (a.kind === "flat")
    return b.kind === "flat" && a.pricePerKwh === b.pricePerKwh;
  return b.kind === "distributor" && a.distributorId === b.distributorId;
}
