import { describe, expect, it } from "vitest";
import type { PowerUsage, UsageInput, UsageResult } from "./types";
import { calculateUsage } from "./usage";

const PRICE = 100;

function power(
  watts: number,
  hours: number,
  minutes: number,
  daysPerMonth = 30,
): PowerUsage {
  return { mode: "power", watts, quantity: 1, hours, minutes, daysPerMonth };
}

function expectFinite(result: UsageResult) {
  for (const value of Object.values(result)) {
    if (value !== null) expect(Number.isFinite(value)).toBe(true);
  }
}

describe("calculateUsage — acceptance cases", () => {
  it("1000 W for 8 h over 30 days", () => {
    const result = calculateUsage(power(1000, 8, 0), PRICE);
    expect(result.monthlyKwh).toBeCloseTo(240);
    expect(result.monthlyCost).toBeCloseTo(24000);
    expect(result.yearlyCost).toBeCloseTo(288000);
    expect(result.dailyCost).toBeCloseTo(800);
    expect(result.hourlyCost).toBeCloseTo(100);
  });

  it("5000 W for 15 min over 30 days", () => {
    const result = calculateUsage(power(5000, 0, 15), PRICE);
    expect(result.monthlyKwh).toBeCloseTo(37.5);
    expect(result.monthlyCost).toBeCloseTo(3750);
  });

  it("1500 W for 30 min over 30 days", () => {
    const result = calculateUsage(power(1500, 0, 30), PRICE);
    expect(result.monthlyKwh).toBeCloseTo(22.5);
    expect(result.monthlyCost).toBeCloseTo(2250);
  });

  it("300 W for 8 h over 30 days", () => {
    const result = calculateUsage(power(300, 8, 0), PRICE);
    expect(result.monthlyKwh).toBeCloseTo(72);
    expect(result.monthlyCost).toBeCloseTo(7200);
  });

  it("refrigerator at 30 kWh per month from its label", () => {
    const result = calculateUsage(
      { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
      PRICE,
    );
    expect(result.monthlyCost).toBeCloseTo(3000);
    expect(result.yearlyCost).toBeCloseTo(36000);
    expect(result.hourlyCost).toBeNull();
  });
});

describe("calculateUsage — edges", () => {
  it("multiplies by quantity in both modes", () => {
    expect(
      calculateUsage({ ...power(1000, 8, 0), quantity: 3 }, PRICE).monthlyKwh,
    ).toBeCloseTo(720);
    expect(
      calculateUsage({ ...power(1000, 8, 0), quantity: 3 }, PRICE).hourlyCost,
    ).toBeCloseTo(300);
    expect(
      calculateUsage({ mode: "monthlyKwh", monthlyKwh: 30, quantity: 2 }, PRICE)
        .monthlyKwh,
    ).toBeCloseTo(60);
  });

  it("adds hours and minutes", () => {
    expect(calculateUsage(power(1000, 1, 30), PRICE).dailyKwh).toBeCloseTo(1.5);
  });

  it("accepts decimal power, hours, rate and label kWh", () => {
    expect(
      calculateUsage(power(1500.5, 2.5, 0, 30), 98.75).monthlyCost,
    ).toBeCloseTo(1.5005 * 2.5 * 30 * 98.75);
    expect(
      calculateUsage({ mode: "monthlyKwh", monthlyKwh: 32.4, quantity: 1 }, 100)
        .monthlyCost,
    ).toBeCloseTo(3240);
  });

  it("follows the rate when it changes", () => {
    expect(calculateUsage(power(1000, 8, 0), 125).monthlyCost).toBeCloseTo(
      30000,
    );
  });

  it("spreads label kWh over 30 days for the daily figures", () => {
    const result = calculateUsage(
      { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
      PRICE,
    );
    expect(result.dailyKwh).toBeCloseTo(1);
    expect(result.dailyCost).toBeCloseTo(100);
  });

  it.each<[string, UsageInput, number]>([
    ["zero power", power(0, 8, 0), PRICE],
    ["zero time", power(1000, 0, 0), PRICE],
    ["zero days", power(1000, 8, 0, 0), PRICE],
    ["zero rate", power(1000, 8, 0), 0],
    [
      "zero label kWh",
      { mode: "monthlyKwh", monthlyKwh: 0, quantity: 1 },
      PRICE,
    ],
  ])("%s gives zero cost, never NaN", (_, usage, price) => {
    const result = calculateUsage(usage, price);
    expectFinite(result);
    expect(result.monthlyCost).toBe(0);
    expect(result.yearlyCost).toBe(0);
  });

  it("zero days still shows the cost of a day of use", () => {
    expect(calculateUsage(power(1000, 8, 0, 0), PRICE).dailyCost).toBeCloseTo(
      800,
    );
  });

  it.each<[string, UsageInput, number]>([
    ["NaN power", power(Number.NaN, 8, 0), PRICE],
    ["infinite power", power(Number.POSITIVE_INFINITY, 8, 0), PRICE],
    ["negative hours", power(1000, -1, 0), PRICE],
    ["infinite days", power(1000, 8, 0, Number.POSITIVE_INFINITY), PRICE],
    ["NaN rate", power(1000, 8, 0), Number.NaN],
    ["negative rate", power(1000, 8, 0), -1],
    ["NaN quantity", { ...power(1000, 8, 0), quantity: Number.NaN }, PRICE],
    [
      "infinite label kWh",
      { mode: "monthlyKwh", monthlyKwh: Infinity, quantity: 1 },
      PRICE,
    ],
  ])("unvalidated %s still yields finite numbers", (_, usage, price) => {
    expectFinite(calculateUsage(usage, price));
  });
});
