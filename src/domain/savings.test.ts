import { describe, expect, it } from "vitest";
import { simulateSavings } from "./savings";
import type {
  MonthlyKwhUsage,
  PowerUsage,
  SavingsResult,
  Tariff,
} from "./types";

const PRICE: Tariff = { kind: "flat", pricePerKwh: 100 };
const FREE: Tariff = { kind: "flat", pricePerKwh: 0 };
const AIR_CONDITIONER: PowerUsage = {
  mode: "power",
  watts: 1000,
  quantity: 1,
  hours: 8,
  minutes: 0,
  daysPerMonth: 30,
};
const FRIDGE: MonthlyKwhUsage = {
  mode: "monthlyKwh",
  monthlyKwh: 30,
  quantity: 1,
};

function expectSaving(result: SavingsResult, expected: Record<string, number>) {
  for (const [key, value] of Object.entries(expected)) {
    expect(result[key as keyof SavingsResult]).toBeCloseTo(value);
  }
}

describe("simulateSavings — time mode", () => {
  it("cutting 8 h down to 6 h", () => {
    const result = simulateSavings(
      AIR_CONDITIONER,
      { mode: "time", hours: 6, minutes: 0 },
      PRICE,
    );
    expectSaving(result, {
      monthlySaving: 6000,
      yearlySaving: 72000,
      monthlyKwhSaved: 60,
      percent: 25,
    });
    expect(result.current.monthlyCost).toBeCloseTo(24000);
    expect(result.proposed.monthlyCost).toBeCloseTo(18000);
  });

  it("steps in minutes for short-use appliances", () => {
    const shower: PowerUsage = {
      ...AIR_CONDITIONER,
      watts: 5000,
      hours: 0,
      minutes: 15,
    };
    const result = simulateSavings(
      shower,
      { mode: "time", hours: 0, minutes: 10 },
      PRICE,
    );
    expectSaving(result, { monthlyKwhSaved: 12.5, monthlySaving: 1250 });
    expect(result.percent).toBeCloseTo(100 / 3);
  });

  it("clamps a longer target to the current use: no negative saving", () => {
    const result = simulateSavings(
      AIR_CONDITIONER,
      { mode: "time", hours: 10, minutes: 0 },
      PRICE,
    );
    expectSaving(result, { monthlySaving: 0, monthlyKwhSaved: 0, percent: 0 });
  });

  it("clamps a negative target to zero: the saving never exceeds the original", () => {
    const result = simulateSavings(
      AIR_CONDITIONER,
      { mode: "time", hours: -3, minutes: 0 },
      PRICE,
    );
    expectSaving(result, {
      monthlySaving: 24000,
      monthlyKwhSaved: 240,
      percent: 100,
    });
  });

  it("leaves a label figure untouched", () => {
    const result = simulateSavings(
      FRIDGE,
      { mode: "time", hours: 1, minutes: 0 },
      PRICE,
    );
    expectSaving(result, { monthlySaving: 0, percent: 0 });
  });
});

describe("simulateSavings — percent mode", () => {
  it("reduces label consumption by a share", () => {
    const result = simulateSavings(
      FRIDGE,
      { mode: "percent", percent: 20 },
      PRICE,
    );
    expectSaving(result, {
      monthlyKwhSaved: 6,
      monthlySaving: 600,
      yearlySaving: 7200,
      percent: 20,
    });
  });

  it("also works on power usage", () => {
    const result = simulateSavings(
      AIR_CONDITIONER,
      { mode: "percent", percent: 25 },
      PRICE,
    );
    expectSaving(result, { monthlySaving: 6000, percent: 25 });
  });

  it.each([
    [150, 100],
    [-10, 0],
    [Number.NaN, 0],
  ])("clamps %s %% to %s %%", (requested, applied) => {
    const result = simulateSavings(
      FRIDGE,
      { mode: "percent", percent: requested },
      PRICE,
    );
    expect(result.percent).toBeCloseTo(applied);
  });
});

describe("simulateSavings — zero current use", () => {
  it.each([
    ["no running time", { ...AIR_CONDITIONER, hours: 0 }],
    ["no power", { ...AIR_CONDITIONER, watts: 0 }],
    ["no label kWh", { ...FRIDGE, monthlyKwh: 0 }],
  ] as const)("%s saves 0 and 0 %% without dividing by zero", (_, usage) => {
    for (const target of [
      { mode: "time", hours: 0, minutes: 0 },
      { mode: "percent", percent: 50 },
    ] as const) {
      const result = simulateSavings(usage, target, PRICE);
      expect(result.percent).toBe(0);
      expect(result.monthlySaving).toBe(0);
      expect(Number.isFinite(result.yearlySaving)).toBe(true);
    }
  });

  it("a zero rate saves kWh but no money", () => {
    const result = simulateSavings(
      AIR_CONDITIONER,
      { mode: "time", hours: 6, minutes: 0 },
      FREE,
    );
    expectSaving(result, {
      monthlyKwhSaved: 60,
      percent: 25,
      monthlySaving: 0,
    });
  });
});
