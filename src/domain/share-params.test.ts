import { APPLIANCES } from "@/data/appliances";
import { describe, expect, it } from "vitest";
import {
  parseShareParams,
  serializeShareParams,
  SHARE_PARAMS,
} from "./share-params";
import { DEFAULT_TARIFF_CHOICE } from "./tariff";
import type { ApplianceConfig, PowerUsage } from "./types";

const AIR_USAGE: PowerUsage = {
  mode: "power",
  watts: 1000,
  quantity: 1,
  hours: 8,
  minutes: 0,
  daysPerMonth: 30,
};

const AIR: ApplianceConfig = {
  applianceSlug: "aire-acondicionado",
  usage: AIR_USAGE,
  tariff: DEFAULT_TARIFF_CHOICE,
};

const SHOWER_DEFAULTS = {
  mode: "power",
  watts: 5500,
  quantity: 1,
  hours: 0,
  minutes: 10,
  daysPerMonth: 30,
} as const;

const parse = (query: string, fallback?: string) =>
  parseShareParams(new URLSearchParams(query), fallback);

describe("parseShareParams — what is not a share link", () => {
  it.each([
    ["no source", null],
    ["an empty query", new URLSearchParams("")],
    ["only foreign parameters", new URLSearchParams("utm_source=wa&x=1")],
  ])("%s → null", (_, source) => {
    expect(parseShareParams(source)).toBeNull();
  });
});

describe("parseShareParams — valid links", () => {
  it("reads the power of the default appliance and keeps the rest", () => {
    expect(parse("w=300")).toEqual({
      ...AIR,
      usage: { ...AIR_USAGE, watts: 300 },
    });
  });

  it.each<[string, string, Partial<ApplianceConfig>]>([
    [
      "a fan for 8 h with 2 h less",
      "a=ventilador&w=300&r=120",
      {
        applianceSlug: "ventilador",
        usage: { ...AIR_USAGE, watts: 300 },
        savingsTarget: { mode: "time", hours: 6, minutes: 0 },
      },
    ],
    [
      "a shower of 15 minutes at another rate",
      "a=ducha-electrica&n=15&t=85.5",
      {
        applianceSlug: "ducha-electrica",
        usage: { ...SHOWER_DEFAULTS, minutes: 15 },
        tariff: { kind: "flat", pricePerKwh: 85.5 },
      },
    ],
    [
      "two air conditioners for 7,5 h with a comma",
      "q=2&h=7,5",
      { usage: { ...AIR_USAGE, quantity: 2, hours: 7.5 } },
    ],
    [
      "the fridge with a 40 % cut",
      "a=refrigeradora&r=40",
      {
        applianceSlug: "refrigeradora",
        usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
        savingsTarget: { mode: "percent", percent: 40 },
      },
    ],
    [
      "the air conditioner on its label figure",
      "m=k&k=240&q=1",
      { usage: { mode: "monthlyKwh", monthlyKwh: 240, quantity: 1 } },
    ],
    [
      "the fridge with power and time",
      "a=refrigeradora&m=p&w=150&q=1&h=8&n=0&d=30",
      {
        applianceSlug: "refrigeradora",
        usage: { ...AIR_USAGE, watts: 150 },
      },
    ],
    [
      "a zero rate and no reduction",
      "t=0&r=0",
      {
        tariff: { kind: "flat", pricePerKwh: 0 },
        savingsTarget: { mode: "time", hours: 8, minutes: 0 },
      },
    ],
  ])("%s", (_, query, expected) => {
    expect(parse(query)).toEqual({ ...AIR, ...expected });
  });

  it("a missing appliance is the one the page opens with", () => {
    expect(parse("q=2", "refrigeradora")).toEqual({
      applianceSlug: "refrigeradora",
      usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 2 },
      tariff: DEFAULT_TARIFF_CHOICE,
    });
  });
});

describe("parseShareParams — tariff", () => {
  it.each<[string, string, ApplianceConfig["tariff"]]>([
    ["a distributor", "e=cnfl", { kind: "distributor", distributorId: "cnfl" }],
    [
      "a distributor wins over a rate",
      "e=jasec&t=50",
      { kind: "distributor", distributorId: "jasec" },
    ],
    [
      "a rate from a link shared before distributors",
      "t=120",
      { kind: "flat", pricePerKwh: 120 },
    ],
    [
      "an unknown distributor falls back to the rate",
      "e=xyz&t=50",
      { kind: "flat", pricePerKwh: 50 },
    ],
    ["the default distributor", "e=ice", DEFAULT_TARIFF_CHOICE],
  ])("%s", (_, query, tariff) => {
    expect(parse(query)).toEqual({ ...AIR, tariff });
  });

  it.each<[string, ApplianceConfig["tariff"], string]>([
    ["the default distributor", DEFAULT_TARIFF_CHOICE, ""],
    [
      "another distributor",
      { kind: "distributor", distributorId: "coopesantos" },
      "e=coopesantos",
    ],
    ["a flat rate, even 100", { kind: "flat", pricePerKwh: 100 }, "t=100"],
  ])("serializes %s", (_, tariff, query) => {
    expect(serializeShareParams({ ...AIR, tariff })).toBe(query);
  });
});

describe("parseShareParams — invalid values take their default", () => {
  it.each([
    ["negative power", "w=-5"],
    ["hours past a day", "h=99"],
    ["an unknown appliance", "a=xyz"],
    ["NaN", "w=NaN"],
    ["Infinity", "w=Infinity"],
    ["scientific notation", "w=1e3"],
    ["an empty value", "w="],
    ["a repeated key", "w=100&w=200"],
    ["a value too long", `w=${"1".repeat(41)}`],
    ["hundreds of digits", `w=${"9".repeat(400)}`],
    ["a decimal quantity", "q=1.5"],
    ["zero units", "q=0"],
    ["32 days", "d=32"],
    ["60 minutes", "n=60"],
    ["an unknown distributor", "e=xyz"],
    ["a repeated distributor", "e=cnfl&e=jasec"],
    ["a negative rate", "t=-1"],
    ["text as rate", "t=barato"],
    ["an unknown mode", "m=z"],
    ["a switched mode without its values", "m=k"],
    ["a reduction longer than the use", "r=500"],
    ["a negative reduction", "r=-30"],
    ["an encoded mess", "w=%E0%A4%A&a=%&h=,,,"],
    ["everything wrong at once", "w=-5&h=99&a=xyz&n=abc&d=1.5&t=-2&r=x"],
  ])("%s → the default appliance as is", (_, query) => {
    expect(parse(query)).toEqual(AIR);
  });

  it("keeps the valid values next to the invalid ones", () => {
    expect(parse("w=-5&h=6&d=99")).toEqual({
      ...AIR,
      usage: { ...AIR_USAGE, hours: 6 },
    });
  });

  it("hours plus minutes past a day leave the defaults", () => {
    expect(parse("a=ducha-electrica&h=24")).toEqual({
      ...AIR,
      applianceSlug: "ducha-electrica",
      usage: SHOWER_DEFAULTS,
    });
    expect(parse("h=24&n=30")).toEqual({
      ...AIR,
      usage: { ...AIR_USAGE, hours: 24 },
    });
  });

  it("a cut above 100 % is left to the calculator", () => {
    expect(parse("a=refrigeradora&r=101")).not.toHaveProperty("savingsTarget");
  });

  it("an incomplete switched mode keeps the default mode and its values", () => {
    expect(parse("a=refrigeradora&m=p&w=150&q=3")).toEqual({
      ...AIR,
      applianceSlug: "refrigeradora",
      usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 3 },
    });
  });
});

describe("serializeShareParams", () => {
  it("leaves the starting configuration without a query", () => {
    expect(serializeShareParams(AIR)).toBe("");
  });

  it.each<[string, ApplianceConfig, string]>([
    ["another power", { ...AIR, usage: { ...AIR_USAGE, watts: 300 } }, "w=300"],
    [
      "another appliance with its defaults",
      {
        ...AIR,
        applianceSlug: "ducha-electrica",
        usage: SHOWER_DEFAULTS,
      },
      "a=ducha-electrica",
    ],
    [
      "decimals with a dot",
      {
        ...AIR,
        usage: { ...AIR_USAGE, hours: 7.5 },
        tariff: { kind: "flat", pricePerKwh: 85.25 },
      },
      "h=7.5&t=85.25",
    ],
    [
      "a reduction as minutes taken off",
      { ...AIR, savingsTarget: { mode: "time", hours: 6, minutes: 0 } },
      "r=120",
    ],
    [
      "a switched mode with all its values",
      { ...AIR, usage: { mode: "monthlyKwh", monthlyKwh: 240, quantity: 1 } },
      "m=k&k=240&q=1",
    ],
    [
      "a percent cut",
      {
        ...AIR,
        applianceSlug: "refrigeradora",
        usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
        savingsTarget: { mode: "percent", percent: 40 },
      },
      "a=refrigeradora&r=40",
    ],
    [
      "a target longer than the use as no cut",
      { ...AIR, savingsTarget: { mode: "time", hours: 9, minutes: 0 } },
      "r=0",
    ],
    [
      "a reduction of the other mode is left out",
      { ...AIR, savingsTarget: { mode: "percent", percent: 10 } },
      "",
    ],
  ])("%s → %s", (_, config, query) => {
    expect(serializeShareParams(config)).toBe(query);
  });

  it("leaves out the appliance the page opens with", () => {
    const fridge: ApplianceConfig = {
      applianceSlug: "refrigeradora",
      usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 2 },
      tariff: DEFAULT_TARIFF_CHOICE,
    };
    expect(serializeShareParams(fridge, "refrigeradora")).toBe("q=2");
    expect(serializeShareParams(AIR, "refrigeradora")).toBe(
      "a=aire-acondicionado",
    );
  });

  it("uses only the short keys", () => {
    const query = serializeShareParams({
      applianceSlug: "laptop",
      usage: {
        ...AIR_USAGE,
        watts: 65,
        quantity: 2,
        minutes: 15,
        daysPerMonth: 20,
      },
      tariff: { kind: "flat", pricePerKwh: 120 },
      savingsTarget: { mode: "time", hours: 5, minutes: 0 },
    });
    expect(query).toBe("a=laptop&w=65&q=2&h=8&n=15&d=20&t=120&r=195");
    const used = new Set(Object.values(SHARE_PARAMS));
    for (const key of new URLSearchParams(query).keys()) {
      expect(
        used.has(key as (typeof SHARE_PARAMS)[keyof typeof SHARE_PARAMS]),
      ).toBe(true);
    }
  });
});

describe("round trip", () => {
  const configs: ApplianceConfig[] = [
    { ...AIR, usage: { ...AIR_USAGE, watts: 2500, hours: 3, minutes: 45 } },
    {
      ...AIR,
      tariff: { kind: "flat", pricePerKwh: 0 },
      savingsTarget: { mode: "time", hours: 0, minutes: 0 },
    },
    {
      ...AIR,
      usage: { ...AIR_USAGE, hours: 7.5 },
      savingsTarget: { mode: "time", hours: 5, minutes: 15 },
    },
    {
      applianceSlug: "refrigeradora",
      usage: { mode: "monthlyKwh", monthlyKwh: 44.5, quantity: 2 },
      tariff: { kind: "flat", pricePerKwh: 98.7 },
      savingsTarget: { mode: "percent", percent: 35 },
    },
    {
      applianceSlug: "refrigeradora",
      usage: { ...AIR_USAGE, watts: 125 },
      tariff: DEFAULT_TARIFF_CHOICE,
    },
    ...APPLIANCES.map((appliance) => ({
      applianceSlug: appliance.slug,
      usage: { ...appliance.defaults, quantity: 3 },
      tariff: { kind: "flat" as const, pricePerKwh: 110 },
    })),
  ];

  it.each(configs.map((config) => [config.applianceSlug, config] as const))(
    "%s comes back the same",
    (_, config) => {
      expect(parse(serializeShareParams(config))).toEqual(config);
    },
  );
});
