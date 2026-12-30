import {
  EMPTY_HOUSEHOLD,
  HOUSEHOLD_STORAGE_KEY,
  LEGACY_HOUSEHOLD_STORAGE_KEY,
  serializeHousehold,
  type StoredHousehold,
} from "@/domain/household-storage";
import { describe, expect, it, vi } from "vitest";
import { createHouseholdStore } from "./household-store";

const HOUSEHOLD: StoredHousehold = {
  tariff: { kind: "distributor", distributorId: "jasec" },
  items: [
    {
      id: "a1",
      applianceSlug: "ventilador",
      name: "Ventilador",
      usage: {
        mode: "power",
        watts: 90,
        quantity: 2,
        hours: 8,
        minutes: 0,
        daysPerMonth: 30,
      },
    },
  ],
};

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

describe("household store", () => {
  it("starts empty on the server", () => {
    const store = createHouseholdStore(() => memoryStorage());
    expect(store.getServerSnapshot()).toEqual({
      household: EMPTY_HOUSEHOLD,
      persistent: true,
    });
  });

  it("reads what was saved, once, and keeps the same snapshot", () => {
    const storage = memoryStorage({
      [HOUSEHOLD_STORAGE_KEY]: serializeHousehold(HOUSEHOLD),
    });
    const getItem = vi.spyOn(storage, "getItem");
    const store = createHouseholdStore(() => storage);

    const first = store.getSnapshot();
    expect(first.household).toEqual(HOUSEHOLD);
    expect(store.getSnapshot()).toBe(first);
    expect(getItem).toHaveBeenCalledTimes(1);
  });

  it("reads what version 1 saved and moves it over on the next save", () => {
    const legacy = JSON.stringify({
      version: 1,
      pricePerKwh: 120,
      items: HOUSEHOLD.items,
    });
    const storage = memoryStorage({ [LEGACY_HOUSEHOLD_STORAGE_KEY]: legacy });
    const store = createHouseholdStore(() => storage);

    const migrated = store.getSnapshot().household;
    expect(migrated).toEqual({
      tariff: { kind: "flat", pricePerKwh: 120 },
      items: HOUSEHOLD.items,
    });
    // Reading changes nothing.
    expect(storage.getItem(LEGACY_HOUSEHOLD_STORAGE_KEY)).toBe(legacy);

    store.save(migrated);
    expect(storage.getItem(HOUSEHOLD_STORAGE_KEY)).toBe(
      serializeHousehold(migrated),
    );
    expect(storage.getItem(LEGACY_HOUSEHOLD_STORAGE_KEY)).toBeNull();
  });

  it("the new key wins over the old one, and clearing removes both", () => {
    const storage = memoryStorage({
      [HOUSEHOLD_STORAGE_KEY]: serializeHousehold(HOUSEHOLD),
      [LEGACY_HOUSEHOLD_STORAGE_KEY]: JSON.stringify({
        version: 1,
        pricePerKwh: 50,
        items: [],
      }),
    });
    const store = createHouseholdStore(() => storage);
    expect(store.getSnapshot().household).toEqual(HOUSEHOLD);

    store.clear();
    expect(storage.length).toBe(0);
  });

  it("corrupt data reads as the empty household", () => {
    const store = createHouseholdStore(() =>
      memoryStorage({ [HOUSEHOLD_STORAGE_KEY]: "{not json" }),
    );
    expect(store.getSnapshot()).toEqual({
      household: EMPTY_HOUSEHOLD,
      persistent: true,
    });
  });

  it("saves, tells its listeners, and clears", () => {
    const storage = memoryStorage();
    const store = createHouseholdStore(() => storage);
    const listener = vi.fn();
    store.subscribe(listener);

    store.save(HOUSEHOLD);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(storage.getItem(HOUSEHOLD_STORAGE_KEY)).toBe(
      serializeHousehold(HOUSEHOLD),
    );
    expect(store.getSnapshot().household).toBe(HOUSEHOLD);

    store.clear();
    expect(storage.getItem(HOUSEHOLD_STORAGE_KEY)).toBeNull();
    expect(store.getSnapshot().household).toEqual(EMPTY_HOUSEHOLD);
  });

  it("blocked storage: an empty household that lives in memory", () => {
    const store = createHouseholdStore(() => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    });
    expect(store.getSnapshot()).toEqual({
      household: EMPTY_HOUSEHOLD,
      persistent: false,
    });

    const unsubscribe = store.subscribe(() => {});
    store.save(HOUSEHOLD);
    expect(store.getSnapshot()).toEqual({
      household: HOUSEHOLD,
      persistent: false,
    });
    expect(() => store.clear()).not.toThrow();

    // Memory is all there is: a new reader keeps it.
    store.save(HOUSEHOLD);
    unsubscribe();
    expect(store.getSnapshot().household).toBe(HOUSEHOLD);
  });

  it("full storage keeps the change in memory and says it is not saved", () => {
    const storage = memoryStorage();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    const store = createHouseholdStore(() => storage);

    store.save(HOUSEHOLD);
    expect(store.getSnapshot()).toEqual({
      household: HOUSEHOLD,
      persistent: false,
    });
  });

  it("follows another tab through the storage event", () => {
    const storage = memoryStorage();
    const store = createHouseholdStore(() => storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    expect(store.getSnapshot().household).toEqual(EMPTY_HOUSEHOLD);

    storage.setItem(HOUSEHOLD_STORAGE_KEY, serializeHousehold(HOUSEHOLD));
    window.dispatchEvent(new StorageEvent("storage", { key: "other" }));
    expect(listener).not.toHaveBeenCalled();
    window.dispatchEvent(
      new StorageEvent("storage", { key: HOUSEHOLD_STORAGE_KEY }),
    );
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().household).toEqual(HOUSEHOLD);

    unsubscribe();
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("reads the storage again once nobody follows it", () => {
    const storage = memoryStorage();
    const store = createHouseholdStore(() => storage);
    const unsubscribe = store.subscribe(() => {});
    expect(store.getSnapshot().household).toEqual(EMPTY_HOUSEHOLD);
    unsubscribe();

    storage.setItem(HOUSEHOLD_STORAGE_KEY, serializeHousehold(HOUSEHOLD));
    expect(store.getSnapshot().household).toEqual(HOUSEHOLD);
  });
});
