"use client";

import { Calculator } from "@/components/calculator/calculator";
import {
  completeConfig,
  withoutSuggestedSavings,
  type CalculatorConfig,
} from "@/components/calculator/state";
import {
  HOUSEHOLD_ID,
  HouseholdPanel,
  tariffLabel,
} from "@/components/household/household-panel";
import {
  householdStore,
  useHousehold,
} from "@/components/household/household-store";
import { ShareActions } from "@/components/share/share-actions";
import { Button } from "@/components/ui/button";
import { getAppliance } from "@/data/appliances";
import {
  addHouseholdItem,
  MAX_HOUSEHOLD_ITEMS,
  removeHouseholdItem,
  replaceHouseholdItem,
} from "@/domain/household-storage";
import { parseShareParams, serializeShareParams } from "@/domain/share-params";
import { buildShareText } from "@/domain/share-text";
import { costBase, sameTariffChoice } from "@/domain/tariff";
import type { CostBase, HouseholdItem } from "@/domain/types";
import { calculateUsage } from "@/domain/usage";
import { SITE_URL } from "@/site";
import { HousePlus, Pencil, Save } from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export interface CalculatorAppProps {
  /** The appliance the page opens with; share links leave it out. */
  initialConfig: CalculatorConfig;
}

interface Loaded {
  config: CalculatorConfig;
  /** Bumped to start the calculator over with `config`. */
  key: number;
}

interface Notice {
  /** Grows with every action, so the same message is announced again. */
  id: number;
  text: string;
}

const subscribeNever = () => () => {};

/** `false` while prerendering and hydrating, `true` right after. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

function applianceName(slug: string): string {
  return getAppliance(slug)?.name ?? "Electrodoméstico";
}

function newItemId(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The calculator with what to do with its result: Mi hogar and sharing.
 *
 * The page stays static: the prerendered HTML has the initial appliance and
 * an empty household. Once hydrated, the household comes from `localStorage`
 * and a share link in the query string starts the calculator over with its
 * appliance.
 */
export function CalculatorApp({ initialConfig }: CalculatorAppProps) {
  const hydrated = useHydrated();
  const { household, persistent } = useHousehold();
  const [loaded, setLoaded] = useState<Loaded>({
    config: initialConfig,
    key: 0,
  });
  const [current, setCurrent] = useState(() => completeConfig(initialConfig));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const notices = useRef(0);
  const editBanner = useRef<HTMLDivElement>(null);
  const focusBanner = useRef(false);
  const fallbackSlug = initialConfig.applianceSlug;

  const editingItem =
    household.items.find((item) => item.id === editingId) ?? null;
  const full = household.items.length >= MAX_HOUSEHOLD_ITEMS;

  // The appliance in the calculator is billed on top of the rest of Mi hogar:
  // every other appliance, or all of them when it is a new one.
  const restKwh = household.items.reduce(
    (sum, item) =>
      item.id === editingId
        ? sum
        : sum + calculateUsage(item.usage, 0).monthlyKwh,
    0,
  );
  const base = useMemo(() => costBase(restKwh), [restKwh]);

  const load = useCallback(
    (config: CalculatorConfig, editing: string | null) => {
      setLoaded((previous) => ({ config, key: previous.key + 1 }));
      setCurrent(completeConfig(config));
      setEditingId(editing);
    },
    [],
  );

  const lastQuery = useRef<string | null>(null);
  const followQuery = useCallback(
    (query: string) => {
      if (query === lastQuery.current) return;
      lastQuery.current = query;
      const shared = parseShareParams(new URLSearchParams(query), fallbackSlug);
      if (shared) load(shared, null);
    },
    [fallbackSlug, load],
  );

  useEffect(() => {
    if (!focusBanner.current) return;
    focusBanner.current = false;
    editBanner.current?.focus();
  }, [loaded.key]);

  const announce = (text: string) => setNotice({ id: ++notices.current, text });

  const add = () => {
    if (!current) return;
    const name = applianceName(current.applianceSlug);
    // An empty household takes the tariff in use; otherwise it keeps its own.
    const target =
      household.items.length === 0
        ? { ...household, tariff: current.tariff }
        : household;
    householdStore.save(
      addHouseholdItem(target, {
        id: newItemId(),
        applianceSlug: current.applianceSlug,
        name,
        usage: current.usage,
      }),
    );
    announce(
      sameTariffChoice(target.tariff, current.tariff)
        ? `Agregaste ${name} a Mi hogar.`
        : `Agregaste ${name} a Mi hogar, que usa su tarifa común: ${tariffLabel(target.tariff)}.`,
    );
  };

  const saveEdit = () => {
    if (!current || !editingItem) return;
    const name = applianceName(current.applianceSlug);
    householdStore.save({
      ...replaceHouseholdItem(household, {
        ...editingItem,
        applianceSlug: current.applianceSlug,
        name,
        usage: current.usage,
      }),
      // The item was loaded with the common tariff: a new one is a choice.
      tariff: current.tariff,
    });
    setEditingId(null);
    announce(`Guardaste los cambios de ${name} en Mi hogar.`);
  };

  const cancelEdit = () => {
    setEditingId(null);
    announce("Dejaste de editar. Mi hogar quedó como estaba.");
  };

  const edit = (item: HouseholdItem) => {
    focusBanner.current = true;
    load(
      {
        applianceSlug: item.applianceSlug,
        usage: item.usage,
        tariff: household.tariff,
      },
      item.id,
    );
    setNotice(null);
  };

  const remove = (item: HouseholdItem) => {
    const next = removeHouseholdItem(household, item.id);
    // Nothing worth keeping once the last appliance is gone.
    if (next.items.length === 0) householdStore.clear();
    else householdStore.save(next);
  };

  return (
    <>
      {hydrated ? <ShareQueryReader onQuery={followQuery} /> : null}

      {editingItem ? (
        <div
          ref={editBanner}
          tabIndex={-1}
          className="mb-5 flex scroll-mt-4 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-lime-soft px-4 py-3 text-sm text-ink ring-1 ring-line outline-none focus-visible:outline-3 focus-visible:outline-primary"
        >
          <p className="flex items-start gap-2">
            <Pencil aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Estás editando{" "}
              <strong className="font-semibold">{editingItem.name}</strong> de
              Mi hogar. Cuando termines, guardá los cambios junto al resultado.
            </span>
          </p>
          <Button variant="quiet" onClick={cancelEdit}>
            Cancelar edición
          </Button>
        </div>
      ) : null}

      <Calculator
        key={loaded.key}
        initialConfig={loaded.config}
        onConfigChange={setCurrent}
        base={base}
        actions={
          <ResultActions
            config={current}
            editing={editingItem !== null}
            full={full}
            notice={notice}
            fallbackSlug={fallbackSlug}
            base={base}
            onAdd={add}
            onSave={saveEdit}
          />
        }
      />

      <div className="mt-10 sm:mt-14">
        <HouseholdPanel
          household={household}
          persistent={persistent}
          editingId={editingItem?.id ?? null}
          onEdit={edit}
          onRemove={remove}
          onTariff={(tariff) => householdStore.save({ ...household, tariff })}
          onClear={() => {
            setEditingId(null);
            householdStore.clear();
          }}
        />
      </div>
    </>
  );
}

function ResultActions({
  config,
  editing,
  full,
  notice,
  fallbackSlug,
  base,
  onAdd,
  onSave,
}: {
  config: CalculatorConfig | null;
  editing: boolean;
  full: boolean;
  notice: Notice | null;
  fallbackSlug: string;
  base: CostBase;
  onAdd: () => void;
  onSave: () => void;
}) {
  const hintId = useId();
  const hint = !config
    ? "Corregí los datos marcados para guardarlo o compartirlo."
    : !editing && full
      ? `Mi hogar llegó a ${MAX_HOUSEHOLD_ITEMS} equipos: quitá alguno para agregar otro.`
      : null;

  return (
    <div className="space-y-5 rounded-xl bg-surface p-5 shadow-soft ring-1 ring-line sm:p-6">
      <div>
        {editing ? (
          <Button
            className="w-full"
            disabled={!config}
            aria-describedby={hint ? hintId : undefined}
            onClick={onSave}
          >
            <Save aria-hidden />
            Guardar cambios en Mi hogar
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={!config || full}
            aria-describedby={hint ? hintId : undefined}
            onClick={onAdd}
          >
            <HousePlus aria-hidden />
            Agregar a Mi hogar
          </Button>
        )}
        {hint ? (
          <p id={hintId} className="mt-2 text-sm text-ink-muted">
            {hint}
          </p>
        ) : null}
        <p role="status" className="text-sm text-ink">
          {notice ? (
            <span key={notice.id} className="mt-2 block">
              {notice.text}{" "}
              <a
                href={`#${HOUSEHOLD_ID}`}
                className="font-medium text-primary hover:text-primary-hover"
              >
                Ver Mi hogar
              </a>
            </span>
          ) : null}
        </p>
      </div>

      {config ? (
        <div className="border-t border-line pt-5">
          <ShareActions
            text={buildShareText(config, SITE_URL, base.kWh)}
            query={serializeShareParams(
              withoutSuggestedSavings(config),
              fallbackSlug,
            )}
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Reports the query string, on mount and on every client navigation. It is
 * never rendered on the server, so reading it neither turns the page dynamic
 * nor replaces the prerendered calculator.
 */
function ShareQueryReader({ onQuery }: { onQuery: (query: string) => void }) {
  const searchParams = useSearchParams();
  const query = searchParams?.toString() ?? "";
  useEffect(() => {
    onQuery(query);
  }, [onQuery, query]);
  return null;
}
