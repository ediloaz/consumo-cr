"use client";

import { usageSummary } from "@/components/calculator/results-panel";
import { errorMessage } from "@/components/calculator/messages";
import { toFieldText } from "@/components/calculator/state";
import { ApplianceIcon } from "@/components/icons/appliance-icon";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { NumberField } from "@/components/ui/number-field";
import { getAppliance } from "@/data/appliances";
import { formatCrc, formatKwh, formatPercent } from "@/domain/format";
import { summarizeHousehold } from "@/domain/household";
import type { StoredHousehold } from "@/domain/household-storage";
import type {
  HouseholdEntry,
  HouseholdItem,
  HouseholdSummary,
} from "@/domain/types";
import { validatePricePerKwh } from "@/domain/validation";
import { House, Info, Pencil, Trash, Zap } from "lucide-react";
import { useId, useRef, useState } from "react";

export const HOUSEHOLD_ID = "mi-hogar";

export interface HouseholdPanelProps {
  household: StoredHousehold;
  /** `false` when the browser does not let the page save anything. */
  persistent: boolean;
  /** Item loaded in the calculator to be edited, if any. */
  editingId: string | null;
  onEdit: (item: HouseholdItem) => void;
  onRemove: (item: HouseholdItem) => void;
  onRate: (pricePerKwh: number) => void;
  onClear: () => void;
}

/** Mi hogar: totals, the biggest consumer and every appliance with its share. */
export function HouseholdPanel({
  household,
  persistent,
  editingId,
  onEdit,
  onRemove,
  onRate,
  onClear,
}: HouseholdPanelProps) {
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState("");
  const summary = summarizeHousehold(household.items, household.pricePerKwh);
  const empty = household.items.length === 0;

  const remove = (item: HouseholdItem) => {
    onRemove(item);
    setMessage(`Quitaste ${item.name} de Mi hogar.`);
    // The button pressed is gone: keep the focus in the section.
    heading.current?.focus();
  };

  const clear = () => {
    onClear();
    setMessage("Borraste tus datos de Mi hogar.");
    heading.current?.focus();
  };

  return (
    <section
      id={HOUSEHOLD_ID}
      aria-labelledby={headingId}
      className="scroll-mt-4 rounded-xl bg-surface p-4 shadow-soft ring-1 ring-line sm:p-6"
    >
      <div className="max-w-2xl">
        <h2
          id={headingId}
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-semibold text-ink outline-none"
        >
          Mi hogar
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Sumá tus equipos y mirá cuánto gasta tu casa al mes. Se guarda solo en
          este navegador: nada se envía a ningún servidor.
        </p>
      </div>

      {persistent ? null : (
        <p className="mt-4 flex gap-2.5 rounded-lg bg-sunken p-3 text-sm text-ink">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Este navegador no deja guardar datos, así que Mi hogar dura hasta
            que cierres la página.
          </span>
        </p>
      )}

      {empty ? (
        <div className="mt-5 flex items-start gap-3 rounded-lg bg-sunken p-4 text-sm text-ink">
          <House aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            Todavía no agregaste equipos. Configurá uno en la calculadora y tocá{" "}
            <strong className="font-semibold">Agregar a Mi hogar</strong>.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
          <div className="min-w-0 space-y-5">
            <Totals summary={summary} />
            <RateField pricePerKwh={household.pricePerKwh} onRate={onRate} />
          </div>
          <ol
            aria-label="Equipos de Mi hogar, de mayor a menor consumo"
            className="min-w-0 divide-y divide-line"
          >
            {summary.entries.map((entry) => (
              <EntryRow
                key={entry.item.id}
                entry={entry}
                top={entry === summary.topEntry}
                editing={entry.item.id === editingId}
                onEdit={onEdit}
                onRemove={remove}
              />
            ))}
          </ol>
        </div>
      )}

      <div
        className={cx(
          "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
          empty ? "mt-3" : "mt-6 border-t border-line pt-5",
        )}
      >
        <p role="status" className="text-sm text-ink-muted">
          {message}
        </p>
        {empty ? null : <ClearData onConfirm={clear} />}
      </div>
    </section>
  );
}

function Totals({ summary }: { summary: HouseholdSummary }) {
  const top = summary.topEntry;
  return (
    <div>
      <p className="text-sm font-medium text-ink-muted">Total al mes</p>
      <p className="mt-0.5 font-display text-[clamp(2.5rem,9vw,3.5rem)] leading-none font-semibold tracking-tight text-ink tabular-nums">
        {formatCrc(summary.monthlyCost)}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-line text-ink">
        <div className="bg-sunken px-4 py-3">
          <dt className="text-xs font-medium text-ink-muted">Al año</dt>
          <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums">
            {formatCrc(summary.yearlyCost)}
          </dd>
        </div>
        <div className="bg-sunken px-4 py-3">
          <dt className="text-xs font-medium text-ink-muted">Energía al mes</dt>
          <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums">
            {formatKwh(summary.monthlyKwh)}
          </dd>
        </div>
      </dl>
      {top ? (
        <p className="mt-4 flex items-start gap-2 text-sm text-ink">
          <Zap aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Mayor consumo:{" "}
            <strong className="font-semibold">{top.item.name}</strong>, con el{" "}
            {formatPercent(top.share)} de la energía.
          </span>
        </p>
      ) : null}
    </div>
  );
}

/** The common rate. The text is kept as typed; the household takes it once valid. */
function RateField({
  pricePerKwh,
  onRate,
}: {
  pricePerKwh: number;
  onRate: (pricePerKwh: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? toFieldText(pricePerKwh);
  const check = validatePricePerKwh(text);

  return (
    <NumberField
      label="Tarifa común"
      unit="₡/kWh"
      unitName="colones por kilovatio hora"
      inputMode="decimal"
      value={text}
      onValueChange={(next) => {
        setDraft(next);
        const valid = validatePricePerKwh(next);
        if (valid.ok) onRate(valid.value);
      }}
      error={check.ok ? undefined : errorMessage(check.error)}
      hint="Se aplica a todos los equipos de Mi hogar."
      controlClassName="max-w-48"
    />
  );
}

function EntryRow({
  entry,
  top,
  editing,
  onEdit,
  onRemove,
}: {
  entry: HouseholdEntry;
  top: boolean;
  editing: boolean;
  onEdit: (item: HouseholdItem) => void;
  onRemove: (item: HouseholdItem) => void;
}) {
  const { item, result, share } = entry;
  const icon = getAppliance(item.applianceSlug)?.icon ?? "plug";

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"
        >
          <ApplianceIcon name={icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className="font-semibold text-ink">
              {item.name}
              {editing ? (
                <span className="ml-2 rounded-xs bg-lime px-1.5 py-0.5 align-middle text-xs font-semibold text-ink">
                  En la calculadora
                </span>
              ) : null}
            </p>
            <p className="font-display text-lg font-semibold text-ink tabular-nums">
              {formatCrc(result.monthlyCost)}
              <span className="font-sans text-sm font-medium text-ink-muted">
                /mes
              </span>
            </p>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {usageSummary(item.usage)} · {formatKwh(result.monthlyKwh)}/mes
          </p>
          <div className="mt-2 flex items-center gap-3">
            <div
              aria-hidden
              className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"
            >
              <div
                className={cx(
                  "h-full rounded-full transition-[width] duration-(--motion-base) ease-out-soft",
                  top ? "bg-primary" : "bg-night-bar",
                )}
                style={{ width: `${share}%` }}
              />
            </div>
            <span className="w-14 text-right text-sm font-semibold text-ink tabular-nums">
              {formatPercent(share)}
            </span>
          </div>
          <div className="mt-2 -ml-4 flex flex-wrap">
            <Button
              variant="quiet"
              disabled={editing}
              aria-label={`Editar ${item.name}`}
              onClick={() => onEdit(item)}
            >
              <Pencil aria-hidden />
              Editar
            </Button>
            <Button
              variant="quiet-danger"
              aria-label={`Eliminar ${item.name}`}
              onClick={() => onRemove(item)}
            >
              <Trash aria-hidden />
              Eliminar
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * "Borrar mis datos", with an inline confirmation. The focus goes to the safe
 * answer, and back to the button when the person cancels.
 */
function ClearData({ onConfirm }: { onConfirm: () => void }) {
  const [step, setStep] = useState<"idle" | "asking" | "cancelled">("idle");
  const questionId = useId();

  if (step !== "asking") {
    return (
      <Button
        variant="secondary"
        autoFocus={step === "cancelled"}
        className="self-start sm:self-auto"
        onClick={() => setStep("asking")}
      >
        <Trash aria-hidden />
        Borrar mis datos
      </Button>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby={questionId}
      className="rounded-lg bg-danger-soft p-3 sm:max-w-md"
    >
      <p id={questionId} className="text-sm font-medium text-ink">
        ¿Borrar todos los equipos y la tarifa de Mi hogar? No se puede deshacer.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="danger"
          onClick={() => {
            setStep("idle");
            onConfirm();
          }}
        >
          Sí, borrar
        </Button>
        <Button
          variant="secondary"
          autoFocus
          onClick={() => setStep("cancelled")}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}
