import { getAppliance } from "@/data/appliances";
import { getDistributor } from "@/data/tariffs";
import { DEFAULT_PRICE_PER_KWH } from "./limits";
import { DEFAULT_TARIFF_CHOICE } from "./tariff";
import type { HouseholdItem, TariffChoice, UsageInput } from "./types";
import { validatePricePerKwh, validateUsage } from "./validation";

/** The household as it is saved in the browser. */
export interface StoredHousehold {
  /** One tariff for every appliance of the household. */
  tariff: TariffChoice;
  items: HouseholdItem[];
}

/**
 * Bump it when the saved shape changes. Version 1 kept a flat ₡/kWh rate and
 * is still read, and migrated; anything else is dropped, not misread.
 */
export const HOUSEHOLD_SCHEMA_VERSION = 2;

const LEGACY_SCHEMA_VERSION = 1;

/** `localStorage` key; it carries the version too, so a new one never reads old data. */
export const HOUSEHOLD_STORAGE_KEY = `consumo-cr:mi-hogar:v${HOUSEHOLD_SCHEMA_VERSION}`;

/** Where version 1 was saved: read while the new key is missing, removed on the next save. */
export const LEGACY_HOUSEHOLD_STORAGE_KEY = `consumo-cr:mi-hogar:v${LEGACY_SCHEMA_VERSION}`;

/** Enough for any home, and a bound on what a tampered entry can make the page render. */
export const MAX_HOUSEHOLD_ITEMS = 40;

const MAX_ID_LENGTH = 64;
const MAX_NAME_LENGTH = 80;

export const EMPTY_HOUSEHOLD: StoredHousehold = {
  tariff: DEFAULT_TARIFF_CHOICE,
  items: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function usageOf(value: unknown): UsageInput | null {
  if (!isRecord(value)) return null;
  // A missing or non-numeric value fails validation as an empty field.
  const number = (key: string) => {
    const field = value[key];
    return typeof field === "number" ? field : "";
  };
  const result =
    value.mode === "power"
      ? validateUsage({
          mode: "power",
          watts: number("watts"),
          quantity: number("quantity"),
          hours: number("hours"),
          minutes: number("minutes"),
          daysPerMonth: number("daysPerMonth"),
        })
      : value.mode === "monthlyKwh"
        ? validateUsage({
            mode: "monthlyKwh",
            monthlyKwh: number("monthlyKwh"),
            quantity: number("quantity"),
          })
        : null;
  return result?.ok ? result.value : null;
}

function itemOf(value: unknown): HouseholdItem | null {
  if (!isRecord(value)) return null;
  const { id, applianceSlug, name } = value;
  if (typeof id !== "string" || id === "" || id.length > MAX_ID_LENGTH)
    return null;
  const appliance =
    typeof applianceSlug === "string" ? getAppliance(applianceSlug) : undefined;
  const usage = usageOf(value.usage);
  if (!appliance || !usage) return null;
  return {
    id,
    applianceSlug: appliance.slug,
    name:
      typeof name === "string" &&
      name.trim() !== "" &&
      name.length <= MAX_NAME_LENGTH
        ? name
        : appliance.name,
    usage,
  };
}

function flatPriceOf(value: unknown): number | null {
  if (typeof value !== "number") return null;
  const price = validatePricePerKwh(value);
  return price.ok ? price.value : null;
}

function tariffOf(value: unknown): TariffChoice | null {
  if (!isRecord(value)) return null;
  if (value.kind === "distributor") {
    const { distributorId } = value;
    return typeof distributorId === "string" && getDistributor(distributorId)
      ? { kind: "distributor", distributorId }
      : null;
  }
  const pricePerKwh =
    value.kind === "flat" ? flatPriceOf(value.pricePerKwh) : null;
  return pricePerKwh === null ? null : { kind: "flat", pricePerKwh };
}

/**
 * Version 1 had a flat rate only. The untouched sample rate becomes the
 * default distributor; a rate the person typed is kept as their own.
 */
function legacyTariffOf(pricePerKwh: unknown): TariffChoice {
  const price = flatPriceOf(pricePerKwh);
  return price === null || price === DEFAULT_PRICE_PER_KWH
    ? DEFAULT_TARIFF_CHOICE
    : { kind: "flat", pricePerKwh: price };
}

/**
 * Reads what `serializeHousehold` saved, or what version 1 saved. It never
 * throws: corrupt JSON, an unknown schema version or a wrong shape give the
 * empty household; inside a valid one, each invalid or repeated item is
 * dropped on its own and a wrong tariff goes back to the default one.
 */
export function parseStoredHousehold(raw: string | null): StoredHousehold {
  if (raw === null) return EMPTY_HOUSEHOLD;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_HOUSEHOLD;
  }
  if (
    !isRecord(data) ||
    (data.version !== HOUSEHOLD_SCHEMA_VERSION &&
      data.version !== LEGACY_SCHEMA_VERSION) ||
    !Array.isArray(data.items)
  )
    return EMPTY_HOUSEHOLD;

  const tariff =
    data.version === LEGACY_SCHEMA_VERSION
      ? legacyTariffOf(data.pricePerKwh)
      : (tariffOf(data.tariff) ?? DEFAULT_TARIFF_CHOICE);
  const ids = new Set<string>();
  const items: HouseholdItem[] = [];
  for (const entry of data.items) {
    const item = itemOf(entry);
    if (!item || ids.has(item.id)) continue;
    ids.add(item.id);
    items.push(item);
    if (items.length === MAX_HOUSEHOLD_ITEMS) break;
  }
  return { tariff, items };
}

/** The JSON to save, with the schema version. */
export function serializeHousehold(household: StoredHousehold): string {
  return JSON.stringify({
    version: HOUSEHOLD_SCHEMA_VERSION,
    tariff: household.tariff,
    items: household.items.map(({ id, applianceSlug, name, usage }) => ({
      id,
      applianceSlug,
      name,
      usage,
    })),
  });
}

/** Adds an item at the end; a full household stays as it is. */
export function addHouseholdItem(
  household: StoredHousehold,
  item: HouseholdItem,
): StoredHousehold {
  if (household.items.length >= MAX_HOUSEHOLD_ITEMS) return household;
  return { ...household, items: [...household.items, item] };
}

/** Replaces the item with the same id, keeping its place. */
export function replaceHouseholdItem(
  household: StoredHousehold,
  item: HouseholdItem,
): StoredHousehold {
  return {
    ...household,
    items: household.items.map((current) =>
      current.id === item.id ? item : current,
    ),
  };
}

export function removeHouseholdItem(
  household: StoredHousehold,
  id: string,
): StoredHousehold {
  return {
    ...household,
    items: household.items.filter((item) => item.id !== id),
  };
}
