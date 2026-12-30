import { getAppliance } from "@/data/appliances";
import { DEFAULT_PRICE_PER_KWH } from "./limits";
import type { HouseholdItem, UsageInput } from "./types";
import { validatePricePerKwh, validateUsage } from "./validation";

/** The household as it is saved in the browser. */
export interface StoredHousehold {
  /** One rate for every appliance of the household, in ₡/kWh. */
  pricePerKwh: number;
  items: HouseholdItem[];
}

/** Bump it when the saved shape changes: older data is then dropped, not misread. */
export const HOUSEHOLD_SCHEMA_VERSION = 1;

/** `localStorage` key; it carries the version too, so a new one never reads old data. */
export const HOUSEHOLD_STORAGE_KEY = `consumo-cr:mi-hogar:v${HOUSEHOLD_SCHEMA_VERSION}`;

/** Enough for any home, and a bound on what a tampered entry can make the page render. */
export const MAX_HOUSEHOLD_ITEMS = 40;

const MAX_ID_LENGTH = 64;
const MAX_NAME_LENGTH = 80;

export const EMPTY_HOUSEHOLD: StoredHousehold = {
  pricePerKwh: DEFAULT_PRICE_PER_KWH,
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

/**
 * Reads what `serializeHousehold` saved. It never throws: corrupt JSON, another
 * schema version or a wrong shape give the empty household; inside a valid
 * one, each invalid or repeated item is dropped on its own and a wrong rate
 * goes back to the sample rate.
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
    data.version !== HOUSEHOLD_SCHEMA_VERSION ||
    !Array.isArray(data.items)
  )
    return EMPTY_HOUSEHOLD;

  const price =
    typeof data.pricePerKwh === "number"
      ? validatePricePerKwh(data.pricePerKwh)
      : null;
  const ids = new Set<string>();
  const items: HouseholdItem[] = [];
  for (const entry of data.items) {
    const item = itemOf(entry);
    if (!item || ids.has(item.id)) continue;
    ids.add(item.id);
    items.push(item);
    if (items.length === MAX_HOUSEHOLD_ITEMS) break;
  }
  return {
    pricePerKwh: price?.ok ? price.value : DEFAULT_PRICE_PER_KWH,
    items,
  };
}

/** The JSON to save, with the schema version. */
export function serializeHousehold(household: StoredHousehold): string {
  return JSON.stringify({
    version: HOUSEHOLD_SCHEMA_VERSION,
    pricePerKwh: household.pricePerKwh,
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
