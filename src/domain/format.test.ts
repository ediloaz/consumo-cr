import { describe, expect, it } from "vitest";
import { formatCrc, formatKwh, formatKwhValue, formatPercent } from "./format";

// es-CR separates thousands with U+00A0 or U+202F depending on the ICU build.
const normalize = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

describe("formatCrc", () => {
  it.each([
    [24000, "₡24 000"],
    [288000, "₡288 000"],
    [3750, "₡3 750"],
    [800, "₡800"],
    [37200.4, "₡37 200"],
    [2249.5, "₡2 250"],
    [0, "₡0"],
  ])("%s → %s", (value, expected) => {
    expect(normalize(formatCrc(value))).toBe(expected);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -0, -0.4])(
    "shows %s as ₡0, never NaN, ∞ or a minus sign",
    (value) => {
      expect(normalize(formatCrc(value))).toBe("₡0");
    },
  );
});

describe("formatKwh", () => {
  it.each([
    [240, "240 kWh"],
    [37.5, "37,5 kWh"],
    [22.5, "22,5 kWh"],
    [1.23456, "1,23 kWh"],
    [1234.5, "1 234,5 kWh"],
    [Number.NaN, "0 kWh"],
  ])("%s → %s", (value, expected) => {
    expect(normalize(formatKwh(value))).toBe(expected);
  });

  it("formats the bare number for custom layouts", () => {
    expect(formatKwhValue(37.5)).toBe("37,5");
  });
});

describe("formatPercent", () => {
  it.each([
    [25, "25%"],
    [12.5, "12,5%"],
    [33.3333, "33,3%"],
    [0, "0%"],
    [100, "100%"],
    [Number.NaN, "0%"],
    [-0, "0%"],
  ])("%s → %s", (value, expected) => {
    expect(normalize(formatPercent(value))).toBe(expected);
  });
});
