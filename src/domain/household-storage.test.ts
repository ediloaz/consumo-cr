import { describe, expect, it } from "vitest";
import {
  addHouseholdItem,
  EMPTY_HOUSEHOLD,
  HOUSEHOLD_SCHEMA_VERSION,
  HOUSEHOLD_STORAGE_KEY,
  MAX_HOUSEHOLD_ITEMS,
  parseStoredHousehold,
  removeHouseholdItem,
  replaceHouseholdItem,
  serializeHousehold,
  type StoredHousehold,
} from "./household-storage";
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

const HOUSEHOLD: StoredHousehold = { pricePerKwh: 112.5, items: [AIR, FRIDGE] };

const raw = (data: unknown) => JSON.stringify(data);
const saved = (overrides: Record<string, unknown> = {}) =>
  raw({
    version: HOUSEHOLD_SCHEMA_VERSION,
    pricePerKwh: 100,
    items: [AIR],
    ...overrides,
  });

describe("household storage", () => {
  it("the key carries the schema version", () => {
    expect(HOUSEHOLD_STORAGE_KEY).toBe("consumo-cr:mi-hogar:v1");
  });

  it("reads back what it saved", () => {
    expect(parseStoredHousehold(serializeHousehold(HOUSEHOLD))).toEqual(
      HOUSEHOLD,
    );
  });

  it("saves the version with the data", () => {
    expect(JSON.parse(serializeHousehold(HOUSEHOLD))).toMatchObject({
      version: HOUSEHOLD_SCHEMA_VERSION,
      pricePerKwh: 112.5,
    });
  });

  it("saves only the known fields of each item", () => {
    const extra = { ...AIR, note: "x" } as HouseholdItem;
    const data = JSON.parse(
      serializeHousehold({ pricePerKwh: 100, items: [extra] }),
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
    ["another version", saved({ version: 2 })],
    ["an old version as text", saved({ version: "1" })],
    ["no version", raw({ pricePerKwh: 100, items: [AIR] })],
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
    ["negative", -10],
    ["text", "100"],
    ["null", null],
  ])("a rate that is %s goes back to ₡100", (_, pricePerKwh) => {
    expect(parseStoredHousehold(saved({ pricePerKwh })).pricePerKwh).toBe(100);
  });

  it("keeps a zero rate", () => {
    expect(parseStoredHousehold(saved({ pricePerKwh: 0 })).pricePerKwh).toBe(0);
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

describe("household changes", () => {
  it("adds at the end", () => {
    expect(
      addHouseholdItem({ pricePerKwh: 100, items: [AIR] }, FRIDGE).items,
    ).toEqual([AIR, FRIDGE]);
  });

  it("a full household stays as it is", () => {
    const full: StoredHousehold = {
      pricePerKwh: 100,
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
