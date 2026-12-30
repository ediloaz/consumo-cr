import { describe, expect, it } from "vitest";
import type { PowerUsage } from "./types";
import { calculateUsage } from "./usage";
import {
  type FieldValue,
  type UsageDraft,
  type UsageField,
  type ValidationErrorCode,
  validatePricePerKwh,
  validateUsage,
} from "./validation";

const VALID_POWER = {
  mode: "power",
  watts: "1000",
  quantity: "1",
  hours: "8",
  minutes: "0",
  daysPerMonth: "30",
} as const satisfies UsageDraft;

const VALID_USAGE: PowerUsage = {
  mode: "power",
  watts: 1000,
  quantity: 1,
  hours: 8,
  minutes: 0,
  daysPerMonth: 30,
};

const VALID_LABEL = {
  mode: "monthlyKwh",
  monthlyKwh: "30",
  quantity: "1",
} as const satisfies UsageDraft;

describe("validateUsage — valid drafts", () => {
  it("normalizes text fields into a power usage", () => {
    expect(validateUsage(VALID_POWER)).toEqual({
      ok: true,
      value: {
        mode: "power",
        watts: 1000,
        quantity: 1,
        hours: 8,
        minutes: 0,
        daysPerMonth: 30,
      },
    });
  });

  it("normalizes a label usage", () => {
    expect(validateUsage(VALID_LABEL)).toEqual({
      ok: true,
      value: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
    });
  });

  it("accepts numbers from sliders", () => {
    const result = validateUsage({ ...VALID_POWER, hours: 6.5, minutes: 15 });
    expect(result.ok && result.value).toMatchObject({
      hours: 6.5,
      minutes: 15,
    });
  });

  it.each([
    ["watts", "1500,5", 1500.5],
    ["watts", " 1500.5 ", 1500.5],
    ["hours", "2,5", 2.5],
    ["hours", ".5", 0.5],
    ["minutes", "59", 59],
    ["hours", "24", 24],
    ["daysPerMonth", "31", 31],
    ["watts", "0", 0],
    ["daysPerMonth", "0", 0],
    ["watts", "-0", 0],
  ] as const)("%s %j → %s", (field, input, expected) => {
    const result = validateUsage({
      ...VALID_POWER,
      hours: "0",
      [field]: input,
    });
    expect(result.ok).toBe(true);
    if (result.ok && result.value.mode === "power") {
      expect(result.value[field]).toBe(expected);
      expect(Object.is(result.value[field], -0)).toBe(false);
    }
  });

  it("accepts exactly 24 h of daily use", () => {
    expect(
      validateUsage({ ...VALID_POWER, hours: "23", minutes: "59" }).ok,
    ).toBe(true);
    expect(
      validateUsage({ ...VALID_POWER, hours: "24", minutes: "0" }).ok,
    ).toBe(true);
  });

  it("accepts decimals and zero in label kWh", () => {
    expect(validateUsage({ ...VALID_LABEL, monthlyKwh: "32,4" })).toMatchObject(
      {
        ok: true,
        value: { monthlyKwh: 32.4 },
      },
    );
    expect(validateUsage({ ...VALID_LABEL, monthlyKwh: "0" }).ok).toBe(true);
  });
});

describe("validateUsage — invalid drafts", () => {
  const cases: [string, UsageField, FieldValue, ValidationErrorCode][] = [
    ["NaN", "watts", Number.NaN, "notANumber"],
    ["Infinity", "watts", Number.POSITIVE_INFINITY, "notANumber"],
    ["-Infinity", "hours", Number.NEGATIVE_INFINITY, "notANumber"],
    ["the text Infinity", "watts", "Infinity", "notANumber"],
    ["-1", "watts", "-1", "negative"],
    ["-1 as number", "hours", -1, "negative"],
    ["empty", "watts", "", "required"],
    ["blank", "daysPerMonth", "   ", "required"],
    ["25 h", "hours", "25", "aboveMaximum"],
    ["60 min", "minutes", "60", "aboveMaximum"],
    ["32 d", "daysPerMonth", "32", "aboveMaximum"],
    ["quantity 1.5", "quantity", "1.5", "notInteger"],
    ["quantity 0", "quantity", "0", "belowMinimum"],
    ["days 1.5", "daysPerMonth", "1,5", "notInteger"],
    ["a unit typed in", "hours", "25 h", "notANumber"],
    ["letters", "watts", "abc", "notANumber"],
    ["scientific notation", "watts", "1e3", "notANumber"],
    ["two separators", "watts", "1.000,5", "notANumber"],
    ["too many digits", "watts", "9".repeat(400), "notANumber"],
  ];

  it.each(cases)("%s in %s → %s", (_, field, input, code) => {
    const result = validateUsage({ ...VALID_POWER, [field]: input });
    expect(result).toEqual({ ok: false, errors: { [field]: code } });
  });

  it("rejects more than 24 h once minutes are added", () => {
    expect(
      validateUsage({ ...VALID_POWER, hours: "24", minutes: "1" }),
    ).toEqual({
      ok: false,
      errors: { minutes: "dailyTimeExceeded" },
    });
  });

  it("reports every invalid field at once", () => {
    expect(
      validateUsage({
        ...VALID_POWER,
        watts: "",
        quantity: "1.5",
        daysPerMonth: "32",
      }),
    ).toEqual({
      ok: false,
      errors: {
        watts: "required",
        quantity: "notInteger",
        daysPerMonth: "aboveMaximum",
      },
    });
  });

  it("validates the label fields", () => {
    expect(
      validateUsage({ ...VALID_LABEL, monthlyKwh: "-5", quantity: "" }),
    ).toEqual({
      ok: false,
      errors: { monthlyKwh: "negative", quantity: "required" },
    });
  });

  it.each(cases)(
    "%s never turns into NaN or Infinity in a result",
    (_, field, input) => {
      // Even if the raw value skipped validation, the engine keeps every figure finite.
      const raw: PowerUsage = { ...VALID_USAGE, [field]: Number(input) };
      for (const price of [100, Number(input)]) {
        for (const value of Object.values(calculateUsage(raw, price))) {
          if (value !== null) expect(Number.isFinite(value)).toBe(true);
        }
      }
    },
  );
});

describe("validatePricePerKwh", () => {
  it.each([
    ["100", 100],
    ["98,75", 98.75],
    ["0", 0],
    [125, 125],
  ] as const)("%j → %s", (input, expected) => {
    expect(validatePricePerKwh(input)).toEqual({ ok: true, value: expected });
  });

  it.each([
    ["", "required"],
    ["-1", "negative"],
    [Number.NaN, "notANumber"],
    [Number.POSITIVE_INFINITY, "notANumber"],
    ["₡100", "notANumber"],
  ] as const)("%j → %s", (input, code) => {
    expect(validatePricePerKwh(input)).toEqual({ ok: false, error: code });
  });
});
