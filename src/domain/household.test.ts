import { describe, expect, it } from "vitest";
import { summarizeHousehold } from "./household";
import type { HouseholdItem, Tariff, UsageInput } from "./types";

const PRICE: Tariff = { kind: "flat", pricePerKwh: 100 };
const FREE: Tariff = { kind: "flat", pricePerKwh: 0 };

function item(id: string, usage: UsageInput): HouseholdItem {
  return { id, applianceSlug: id, name: id, usage };
}

function power(watts: number, hours: number, minutes: number): UsageInput {
  return {
    mode: "power",
    watts,
    quantity: 1,
    hours,
    minutes,
    daysPerMonth: 30,
  };
}

const ACCEPTANCE_HOUSEHOLD = [
  item("ac", power(1000, 8, 0)),
  item("shower", power(5000, 0, 15)),
  item("oven", power(1500, 0, 30)),
  item("desktop", power(300, 8, 0)),
];

describe("summarizeHousehold", () => {
  it("totals the four acceptance appliances", () => {
    const summary = summarizeHousehold(ACCEPTANCE_HOUSEHOLD, PRICE);
    expect(summary.monthlyKwh).toBeCloseTo(372);
    expect(summary.monthlyCost).toBeCloseTo(37200);
    expect(summary.yearlyCost).toBeCloseTo(446400);
  });

  it("sorts by consumption and names the top consumer", () => {
    const summary = summarizeHousehold(ACCEPTANCE_HOUSEHOLD, PRICE);
    expect(summary.entries.map((entry) => entry.item.id)).toEqual([
      "ac",
      "desktop",
      "shower",
      "oven",
    ]);
    expect(summary.topEntry?.item.id).toBe("ac");
  });

  it("gives each item its share of the total, adding up to 100", () => {
    const summary = summarizeHousehold(ACCEPTANCE_HOUSEHOLD, PRICE);
    expect(summary.entries[0]?.share).toBeCloseTo((240 / 372) * 100);
    expect(
      summary.entries.reduce((sum, entry) => sum + entry.share, 0),
    ).toBeCloseTo(100);
  });

  it("mixes label and power appliances", () => {
    const summary = summarizeHousehold(
      [
        item("ac", power(1000, 8, 0)),
        item("fridge", { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 }),
      ],
      PRICE,
    );
    expect(summary.monthlyKwh).toBeCloseTo(270);
    expect(summary.monthlyCost).toBeCloseTo(27000);
  });

  it("keeps insertion order between equal consumers", () => {
    const summary = summarizeHousehold(
      [item("first", power(100, 1, 0)), item("second", power(100, 1, 0))],
      PRICE,
    );
    expect(summary.entries.map((entry) => entry.item.id)).toEqual([
      "first",
      "second",
    ]);
  });

  it("an empty household is all zeros with no top consumer", () => {
    const summary = summarizeHousehold([], PRICE);
    expect(summary).toEqual({
      entries: [],
      monthlyKwh: 0,
      monthlyCost: 0,
      yearlyCost: 0,
      topEntry: null,
    });
  });

  it("a household that uses nothing has 0 % shares and no top consumer", () => {
    const summary = summarizeHousehold(
      [item("idle", power(1000, 0, 0))],
      PRICE,
    );
    expect(summary.entries[0]?.share).toBe(0);
    expect(summary.topEntry).toBeNull();
  });

  it("a zero rate keeps kWh and shares but costs nothing", () => {
    const summary = summarizeHousehold(ACCEPTANCE_HOUSEHOLD, FREE);
    expect(summary.monthlyKwh).toBeCloseTo(372);
    expect(summary.monthlyCost).toBe(0);
    expect(summary.topEntry?.item.id).toBe("ac");
  });
});
