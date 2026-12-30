import {
  EMPTY_HOUSEHOLD,
  HOUSEHOLD_STORAGE_KEY,
  LEGACY_HOUSEHOLD_STORAGE_KEY,
  parseStoredHousehold,
  serializeHousehold,
  type StoredHousehold,
} from "@/domain/household-storage";
import { useSyncExternalStore } from "react";

export interface HouseholdSnapshot {
  household: StoredHousehold;
  /** `false` when the browser refused to save: changes last until the page closes. */
  persistent: boolean;
}

export interface HouseholdStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): HouseholdSnapshot;
  getServerSnapshot(): HouseholdSnapshot;
  save(household: StoredHousehold): void;
  clear(): void;
}

/** What the prerendered HTML shows, and what hydration starts from. */
const SERVER_SNAPSHOT: HouseholdSnapshot = {
  household: EMPTY_HOUSEHOLD,
  persistent: true,
};

/**
 * Household kept in memory and mirrored in `localStorage`. Storage that is
 * blocked (even reading `window.localStorage` can throw) or full never breaks
 * the page: the household keeps working in memory and the snapshot says it
 * is not being saved. Other tabs are followed through the `storage` event.
 * What an older version saved is read until the next save moves it over.
 */
export function createHouseholdStore(
  getStorage: () => Storage,
): HouseholdStore {
  let snapshot: HouseholdSnapshot | null = null;
  const listeners = new Set<() => void>();

  const read = (): HouseholdSnapshot => {
    try {
      const storage = getStorage();
      const raw =
        storage.getItem(HOUSEHOLD_STORAGE_KEY) ??
        storage.getItem(LEGACY_HOUSEHOLD_STORAGE_KEY);
      return { household: parseStoredHousehold(raw), persistent: true };
    } catch {
      return { household: EMPTY_HOUSEHOLD, persistent: false };
    }
  };

  const publish = (next: HouseholdSnapshot) => {
    // With nobody following, saved data is the truth; memory only matters
    // when it cannot be saved.
    snapshot = listeners.size > 0 || !next.persistent ? next : null;
    for (const listener of listeners) listener();
  };

  const onStorage = (event: StorageEvent) => {
    if (
      event.key === HOUSEHOLD_STORAGE_KEY ||
      event.key === LEGACY_HOUSEHOLD_STORAGE_KEY ||
      event.key === null
    )
      publish(read());
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        window.removeEventListener("storage", onStorage);
        // Nobody follows the storage now: the next reader starts from it
        // again, unless it cannot be saved and memory is all there is.
        if (snapshot?.persistent) snapshot = null;
      };
    },
    getSnapshot() {
      snapshot ??= read();
      return snapshot;
    },
    getServerSnapshot() {
      return SERVER_SNAPSHOT;
    },
    save(household) {
      let persistent = true;
      try {
        const storage = getStorage();
        storage.setItem(HOUSEHOLD_STORAGE_KEY, serializeHousehold(household));
        storage.removeItem(LEGACY_HOUSEHOLD_STORAGE_KEY);
      } catch {
        persistent = false;
      }
      publish({ household, persistent });
    },
    clear() {
      let persistent = true;
      try {
        const storage = getStorage();
        storage.removeItem(HOUSEHOLD_STORAGE_KEY);
        storage.removeItem(LEGACY_HOUSEHOLD_STORAGE_KEY);
      } catch {
        persistent = false;
      }
      publish({ household: EMPTY_HOUSEHOLD, persistent });
    },
  };
}

export const householdStore = createHouseholdStore(() => window.localStorage);

/** Mi hogar from `localStorage`, empty while prerendering and hydrating. */
export function useHousehold(
  store: HouseholdStore = householdStore,
): HouseholdSnapshot {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}
