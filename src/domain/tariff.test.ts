import { getDistributor, TYPICAL_HOUSEHOLD_KWH } from "@/data/tariffs";
import { describe, expect, it } from "vitest";
import { summarizeHousehold } from "./household";
import { simulateSavings } from "./savings";
import {
  calculateApplianceCost,
  calculateBill,
  costBase,
  DEFAULT_TARIFF_CHOICE,
  resolveTariff,
  sameTariffChoice,
  tariffPosition,
} from "./tariff";
import type {
  BlockTariff,
  FlatTariff,
  HouseholdItem,
  PowerUsage,
} from "./types";
import { calculateUsage } from "./usage";

function tariffOf(id: string): BlockTariff {
  const distributor = getDistributor(id);
  if (!distributor) throw new Error(`Missing ${id}`);
  return distributor.tariff;
}

const CNFL = tariffOf("cnfl");
const ICE = tariffOf("ice");
const FLAT: FlatTariff = { kind: "flat", pricePerKwh: 100 };

function power(watts: number, hours: number, minutes: number): PowerUsage {
  return {
    mode: "power",
    watts,
    quantity: 1,
    hours,
    minutes,
    daysPerMonth: 30,
  };
}

const AIR_CONDITIONER = power(1000, 8, 0); // 240 kWh
const SHOWER = power(5000, 0, 15); // 37,5 kWh

describe("calculateBill — flat", () => {
  it("is kWh × price", () => {
    expect(calculateBill(372, FLAT)).toBeCloseTo(37200);
    expect(calculateBill(0, FLAT)).toBe(0);
  });
});

describe("calculateBill — minimum charge, then blocks (CNFL)", () => {
  const minimum = 1744.8;
  const upTo200 = minimum + 170 * 58.16;
  const upTo300 = upTo200 + 100 * 89.24;

  it.each([
    [0, minimum],
    [10, minimum],
    [30, minimum],
    [31, minimum + 58.16],
    [200, upTo200],
    [201, upTo200 + 89.24],
    [300, upTo300],
    [301, upTo300 + 92.27],
    [500, upTo300 + 200 * 92.27],
  ])("%s kWh → ₡%s", (kWh, expected) => {
    expect(calculateBill(kWh, CNFL)).toBeCloseTo(expected, 6);
  });
});

describe("calculateBill — a fixed charge per block (ICE)", () => {
  const energyTo140 = 140 * 56.14;
  const energyTo195 = energyTo140 + 55 * 63.47;
  const energyTo250 = energyTo195 + 55 * 73.79;
  const energyTo370 = energyTo250 + 120 * 85.78;

  it.each([
    [0, 1147.43],
    [140, 1147.43 + energyTo140],
    [141, 2163.73 + energyTo140 + 63.47],
    [195, 2163.73 + energyTo195],
    [196, 3208.13 + energyTo195 + 73.79],
    [250, 3208.13 + energyTo250],
    [251, 3943.42 + energyTo250 + 85.78],
    [370, 3943.42 + energyTo370],
    [371, 7924.29 + energyTo370 + 99.7],
  ])("%s kWh → ₡%s", (kWh, expected) => {
    expect(calculateBill(kWh, ICE)).toBeCloseTo(expected, 6);
  });

  it("a fraction of a kWh past a border is in the next block", () => {
    expect(calculateBill(140.5, ICE)).toBeCloseTo(
      2163.73 + energyTo140 + 0.5 * 63.47,
      6,
    );
  });

  it("never goes down as consumption grows", () => {
    let previous = -1;
    for (let kWh = 0; kWh <= 600; kWh += 0.5) {
      const bill = calculateBill(kWh, ICE);
      expect(bill).toBeGreaterThanOrEqual(previous);
      previous = bill;
    }
  });

  it.each([-5, Number.NaN, Number.POSITIVE_INFINITY])(
    "%s kWh bills as 0 kWh",
    (kWh) => {
      expect(calculateBill(kWh, ICE)).toBe(1147.43);
    },
  );
});

describe("tariffPosition", () => {
  it.each<[BlockTariff, number, number, number | null, number]>([
    [ICE, 0, 0, 140, 56.14],
    [ICE, 250, 196, 250, 73.79],
    [ICE, 250.2, 251, 370, 85.78],
    [ICE, 1000, 371, null, 99.7],
    [CNFL, 10, 0, 30, 0],
    [CNFL, 287.5, 201, 300, 89.24],
  ])("%#", (tariff, kWh, fromKwh, upToKwh, pricePerKwh) => {
    expect(tariffPosition(kWh, tariff)).toMatchObject({
      fromKwh,
      upToKwh,
      pricePerKwh,
    });
  });
});

describe("calculateApplianceCost", () => {
  it("a flat rate is the plain formula, whatever the base", () => {
    expect(calculateApplianceCost(AIR_CONDITIONER, FLAT, 300)).toEqual(
      calculateUsage(AIR_CONDITIONER, 100),
    );
  });

  // The minimum charge is never billed whole to one appliance: with Mi hogar
  // empty, a shower is billed on top of the typical household, in the block
  // it reaches.
  it("a shower on top of the typical household does not pay the minimum charge", () => {
    const base = costBase(0);
    const cost = calculateApplianceCost(SHOWER, CNFL, base.kWh);
    expect(base).toEqual({ kWh: TYPICAL_HOUSEHOLD_KWH, fromHousehold: false });
    // 250 → 287,5 kWh, all of it in the 201-300 block.
    expect(cost.monthlyKwh).toBeCloseTo(37.5);
    expect(cost.monthlyCost).toBeCloseTo(37.5 * 89.24, 6);
    expect(cost.monthlyCost).not.toBeCloseTo(calculateBill(37.5, CNFL));
    expect(tariffPosition(base.kWh + cost.monthlyKwh, CNFL).pricePerKwh).toBe(
      89.24,
    );
  });

  it("the cost is what the appliance adds to the bill, fixed charge jumps included", () => {
    const cost = calculateApplianceCost(AIR_CONDITIONER, ICE, 250);
    expect(cost.monthlyCost).toBeCloseTo(
      calculateBill(490, ICE) - calculateBill(250, ICE),
      6,
    );
    expect(cost.yearlyCost).toBeCloseTo(cost.monthlyCost * 12, 6);
    // Day and hour use the same ₡/kWh as the month.
    const pricePerKwh = cost.monthlyCost / cost.monthlyKwh;
    expect(cost.dailyCost).toBeCloseTo(8 * pricePerKwh, 6);
    expect(cost.hourlyCost).toBeCloseTo(pricePerKwh, 6);
  });

  it("an appliance that uses nothing costs nothing, but keeps a price per day", () => {
    const idle = { ...AIR_CONDITIONER, daysPerMonth: 0 };
    const cost = calculateApplianceCost(idle, ICE, 250);
    expect(cost.monthlyCost).toBe(0);
    expect(cost.dailyCost).toBeCloseTo(8 * 73.79, 6);
  });
});

describe("simulateSavings with blocks", () => {
  it("the saving is how much the bill goes down", () => {
    const base = 250;
    const result = simulateSavings(
      AIR_CONDITIONER,
      { mode: "time", hours: 6, minutes: 0 },
      ICE,
      base,
    );
    expect(result.monthlySaving).toBeCloseTo(
      calculateBill(base + 240, ICE) - calculateBill(base + 180, ICE),
      6,
    );
    expect(result.yearlySaving).toBeCloseTo(result.monthlySaving * 12, 6);
    expect(result.monthlyKwhSaved).toBeCloseTo(60);
    expect(result.percent).toBeCloseTo(25);
  });
});

describe("summarizeHousehold with blocks", () => {
  const ac: HouseholdItem = {
    id: "ac",
    applianceSlug: "x",
    name: "ac",
    usage: AIR_CONDITIONER,
  };
  const items: HouseholdItem[] = [
    ac,
    { id: "shower", applianceSlug: "x", name: "s", usage: SHOWER },
    { id: "oven", applianceSlug: "x", name: "o", usage: power(1500, 0, 30) },
    { id: "pc", applianceSlug: "x", name: "p", usage: power(300, 8, 0) },
  ];

  it.each([
    ["ICE", ICE],
    ["CNFL", CNFL],
  ])(
    "the total is the bill of the whole household on %s, and the parts add up",
    (_, tariff) => {
      const summary = summarizeHousehold(items, tariff);
      expect(summary.monthlyKwh).toBeCloseTo(372);
      expect(summary.monthlyCost).toBeCloseTo(calculateBill(372, tariff), 6);
      expect(summary.yearlyCost).toBeCloseTo(summary.monthlyCost * 12, 6);
      const parts = summary.entries.reduce(
        (sum, entry) => sum + entry.result.monthlyCost,
        0,
      );
      expect(parts).toBeCloseTo(summary.monthlyCost, 6);
      expect(
        summary.entries.reduce((sum, entry) => sum + entry.share, 0),
      ).toBeCloseTo(100);
      // Each appliance pays its share of the bill by the energy it uses.
      for (const entry of summary.entries) {
        expect(entry.result.monthlyCost / summary.monthlyCost).toBeCloseTo(
          entry.share / 100,
          6,
        );
      }
    },
  );

  it("a household that uses nothing costs nothing", () => {
    const summary = summarizeHousehold(
      [{ ...ac, usage: { ...AIR_CONDITIONER, daysPerMonth: 0 } }],
      ICE,
    );
    expect(summary.monthlyCost).toBe(0);
    expect(summary.entries[0]?.result.monthlyCost).toBe(0);
  });
});

describe("tariff choices", () => {
  it("costBase uses the rest of the household when there is one", () => {
    expect(costBase(120)).toEqual({ kWh: 120, fromHousehold: true });
    expect(costBase(-3)).toEqual({
      kWh: TYPICAL_HOUSEHOLD_KWH,
      fromHousehold: false,
    });
  });

  it("resolves a distributor, a flat rate and an unknown id", () => {
    expect(resolveTariff({ kind: "distributor", distributorId: "cnfl" })).toBe(
      CNFL,
    );
    expect(resolveTariff(FLAT)).toBe(FLAT);
    expect(resolveTariff({ kind: "distributor", distributorId: "xyz" })).toBe(
      resolveTariff(DEFAULT_TARIFF_CHOICE),
    );
  });

  it("compares choices", () => {
    expect(sameTariffChoice(DEFAULT_TARIFF_CHOICE, DEFAULT_TARIFF_CHOICE)).toBe(
      true,
    );
    expect(
      sameTariffChoice(DEFAULT_TARIFF_CHOICE, {
        kind: "distributor",
        distributorId: "cnfl",
      }),
    ).toBe(false);
    expect(
      sameTariffChoice(
        { kind: "flat", pricePerKwh: 100 },
        { kind: "flat", pricePerKwh: 100 },
      ),
    ).toBe(true);
    expect(
      sameTariffChoice(
        { kind: "flat", pricePerKwh: 100 },
        DEFAULT_TARIFF_CHOICE,
      ),
    ).toBe(false);
  });
});
