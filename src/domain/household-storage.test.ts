import { describe, expect, it } from "vitest";
import {
  addHouseholdItem,
  EMPTY_HOUSEHOLD,
  HOUSEHOLD_SCHEMA_VERSION,
  HOUSEHOLD_STORAGE_KEY,
  LEGACY_HOUSEHOLD_STORAGE_KEY,
  MAX_HOUSEHOLD_ITEMS,
  parseStoredHousehold,
  removeHouseholdItem,
  replaceHouseholdItem,
  serializeHousehold,
  type StoredHousehold,
} from "./household-storage";
import { DEFAULT_TARIFF_CHOICE } from "./tariff";
import type { HouseholdItem } from "./types";

const AIR: HouseholdItem = {
  id: "a1",
  applianceSlug: "aire-acondicionado",
  name: "Aire acondicionado",
  usage: {
    mode: "power",
    watts: 1000,
    quantity: 1,
    hours: 8,
    minutes: 0,
    daysPerMonth: 30,
  },
};

const FRIDGE: HouseholdItem = {
  id: "f1",
  applianceSlug: "refrigeradora",
  name: "Refrigeradora",
  usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 2 },
};

const HOUSEHOLD: StoredHousehold = {
  tariff: { kind: "flat", pricePerKwh: 112.5 },
  items: [AIR, FRIDGE],
};

const raw = (data: unknown) => JSON.stringify(data);
const saved = (overrides: Record<string, unknown> = {}) =>
  raw({
    version: HOUSEHOLD_SCHEMA_VERSION,
    tariff: { kind: "distributor", distributorId: "cnfl" },
    items: [AIR],
    ...overrides,
  });
const legacy = (overrides: Record<string, unknown> = {}) =>
  raw({ version: 1, pricePerKwh: 100, items: [AIR, FRIDGE], ...overrides });

describe("household storage", () => {
  it("the key carries the schema version", () => {
    expect(HOUSEHOLD_STORAGE_KEY).toBe("consumo-cr:mi-hogar:v2");
    expect(LEGACY_HOUSEHOLD_STORAGE_KEY).toBe("consumo-cr:mi-hogar:v1");
  });

  it("reads back what it saved", () => {
    expect(parseStoredHousehold(serializeHousehold(HOUSEHOLD))).toEqual(
      HOUSEHOLD,
    );
  });

  it("saves the version with the data", () => {
    expect(JSON.parse(serializeHousehold(HOUSEHOLD))).toMatchObject({
      version: HOUSEHOLD_SCHEMA_VERSION,
      tariff: { kind: "flat", pricePerKwh: 112.5 },
    });
  });

  it("saves only the known fields of each item", () => {
    const extra = { ...AIR, note: "x" } as HouseholdItem;
    const data = JSON.parse(
      serializeHousehold({ tariff: DEFAULT_TARIFF_CHOICE, items: [extra] }),
    );
    expect(Object.keys(data.items[0])).toEqual([
      "id",
      "applianceSlug",
      "name",
      "usage",
    ]);
  });

  it.each([
    ["nothing saved", null],
    ["corrupt JSON", '{"version":1,'],
    ["plain text", "hola"],
    ["JSON null", "null"],
    ["a number", "42"],
    ["an array", "[]"],
    ["a newer version", saved({ version: 3 })],
    ["a version as text", saved({ version: "2" })],
    ["no version", raw({ tariff: DEFAULT_TARIFF_CHOICE, items: [AIR] })],
    ["items that are not a list", saved({ items: { 0: AIR } })],
  ])("%s → the empty household", (_, value) => {
    expect(parseStoredHousehold(value)).toEqual(EMPTY_HOUSEHOLD);
  });

  it.each<[string, unknown]>([
    ["an unknown appliance", { ...AIR, applianceSlug: "nave-espacial" }],
    ["no id", { ...AIR, id: undefined }],
    ["an empty id", { ...AIR, id: "" }],
    ["a huge id", { ...AIR, id: "x".repeat(65) }],
    ["negative watts", { ...AIR, usage: { ...AIR.usage, watts: -5 } }],
    ["watts as text", { ...AIR, usage: { ...AIR.usage, watts: "1000" } }],
    ["26 hours", { ...AIR, usage: { ...AIR.usage, hours: 26 } }],
    ["a missing field", { ...AIR, usage: { mode: "power", watts: 1000 } }],
    ["an unknown mode", { ...AIR, usage: { ...AIR.usage, mode: "solar" } }],
    ["no usage", { ...AIR, usage: null }],
    ["a string", "aire"],
    ["null", null],
  ])("drops an item with %s and keeps the rest", (_, bad) => {
    expect(parseStoredHousehold(saved({ items: [bad, FRIDGE] })).items).toEqual(
      [FRIDGE],
    );
  });

  it("drops a repeated id", () => {
    expect(
      parseStoredHousehold(saved({ items: [AIR, { ...FRIDGE, id: AIR.id }] }))
        .items,
    ).toEqual([AIR]);
  });

  it.each<[string, unknown]>([
    ["missing", undefined],
    ["null", null],
    ["an unknown distributor", { kind: "distributor", distributorId: "xyz" }],
    [
      "a distributor id that is not text",
      { kind: "distributor", distributorId: 1 },
    ],
    ["a negative rate", { kind: "flat", pricePerKwh: -10 }],
    ["a rate as text", { kind: "flat", pricePerKwh: "100" }],
    ["an unknown kind", { kind: "solar", pricePerKwh: 50 }],
    ["a v1 rate in a v2 household", 120],
  ])(
    "a tariff that is %s goes back to the default distributor",
    (_, tariff) => {
      expect(parseStoredHousehold(saved({ tariff })).tariff).toEqual(
        DEFAULT_TARIFF_CHOICE,
      );
    },
  );

  it("keeps a zero rate", () => {
    const tariff = { kind: "flat", pricePerKwh: 0 };
    expect(parseStoredHousehold(saved({ tariff })).tariff).toEqual(tariff);
  });

  it.each<[string, unknown]>([
    ["missing", undefined],
    ["empty", "  "],
    ["not text", 7],
    ["too long", "x".repeat(81)],
  ])("a name that is %s takes the catalog name", (_, name) => {
    expect(
      parseStoredHousehold(saved({ items: [{ ...AIR, name }] })).items[0]?.name,
    ).toBe("Aire acondicionado");
  });

  it(`reads ${MAX_HOUSEHOLD_ITEMS} items at most`, () => {
    const items = Array.from({ length: MAX_HOUSEHOLD_ITEMS + 5 }, (_, i) => ({
      ...AIR,
      id: `i${i}`,
    }));
    expect(parseStoredHousehold(saved({ items })).items).toHaveLength(
      MAX_HOUSEHOLD_ITEMS,
    );
  });
});

describe("household storage — version 1", () => {
  it("keeps every appliance and moves the sample rate to the default distributor", () => {
    expect(parseStoredHousehold(legacy())).toEqual({
      tariff: DEFAULT_TARIFF_CHOICE,
      items: [AIR, FRIDGE],
    });
  });

  it.each([120, 0, 98.75])(
    "keeps a typed rate of ₡%s as a flat one",
    (rate) => {
      expect(
        parseStoredHousehold(legacy({ pricePerKwh: rate })).tariff,
      ).toEqual({
        kind: "flat",
        pricePerKwh: rate,
      });
    },
  );

  it.each<[string, unknown]>([
    ["missing", undefined],
    ["negative", -10],
    ["text", "100"],
  ])("a rate that is %s becomes the default distributor", (_, pricePerKwh) => {
    expect(parseStoredHousehold(legacy({ pricePerKwh })).tariff).toEqual(
      DEFAULT_TARIFF_CHOICE,
    );
  });

  it("saves it back in the new shape", () => {
    const migrated = parseStoredHousehold(legacy({ pricePerKwh: 120 }));
    expect(JSON.parse(serializeHousehold(migrated))).toEqual({
      version: 2,
      tariff: { kind: "flat", pricePerKwh: 120 },
      items: [AIR, FRIDGE],
    });
  });
});

describe("household changes", () => {
  it("adds at the end", () => {
    expect(
      addHouseholdItem({ tariff: DEFAULT_TARIFF_CHOICE, items: [AIR] }, FRIDGE)
        .items,
    ).toEqual([AIR, FRIDGE]);
  });

  it("a full household stays as it is", () => {
    const full: StoredHousehold = {
      tariff: DEFAULT_TARIFF_CHOICE,
      items: Array.from({ length: MAX_HOUSEHOLD_ITEMS }, (_, i) => ({
        ...AIR,
        id: `i${i}`,
      })),
    };
    expect(addHouseholdItem(full, FRIDGE)).toBe(full);
  });

  it("replaces an item in its place", () => {
    const edited = { ...AIR, usage: { ...AIR.usage, hours: 4 } };
    expect(replaceHouseholdItem(HOUSEHOLD, edited)).toEqual({
      ...HOUSEHOLD,
      items: [edited, FRIDGE],
    });
  });

  it("removes by id", () => {
    expect(removeHouseholdItem(HOUSEHOLD, AIR.id)).toEqual({
      ...HOUSEHOLD,
      items: [FRIDGE],
    });
  });
});
