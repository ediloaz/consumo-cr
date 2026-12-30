"use client";

import { RangeSlider } from "@/components/ui/range-slider";
import { cx } from "@/components/ui/cx";
import { formatCrc, formatKwh, formatPercent } from "@/domain/format";
import { useId } from "react";
import { formatDuration, speakDuration } from "./display";
import { PERCENT_STEP, type CalculatorView } from "./state";

export interface SavingsPanelProps {
  view: CalculatorView;
  headingId: string;
  onNewMinutes: (currentMinutes: number, newMinutes: number) => void;
  onPercent: (percent: number) => void;
}

function ComparisonBar({
  label,
  value,
  share,
  tone,
}: {
  label: string;
  value: string;
  share: number;
  tone: "current" | "proposed";
}) {
  return (
    <li>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink-muted">{label}</span>
        <span className="font-display font-semibold tabular-nums">{value}</span>
      </p>
      <div
        aria-hidden
        className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sunken"
      >
        <div
          className={cx(
            "h-full rounded-full transition-[width] duration-(--motion-base) ease-out-soft",
            tone === "current" ? "bg-ink-muted" : "bg-primary",
          )}
          style={{ width: `${share}%` }}
        />
      </div>
    </li>
  );
}

/** "¿Cuánto podrías ahorrar?": less daily time, or a percent cut for label kWh. */
export function SavingsPanel({
  view,
  headingId,
  onNewMinutes,
  onPercent,
}: SavingsPanelProps) {
  const labelId = useId();
  const { savings } = view;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl bg-surface p-5 shadow-soft ring-1 ring-line sm:p-6"
    >
      <h2 id={headingId} className="text-lg font-semibold text-ink">
        ¿Cuánto podrías ahorrar?
      </h2>
      {savings ? (
        <SavingsBody
          savings={savings}
          labelId={labelId}
          onNewMinutes={onNewMinutes}
          onPercent={onPercent}
        />
      ) : (
        <p className="mt-2 text-sm text-ink-muted">
          Con los datos completos vas a ver cuánto podrías ahorrar.
        </p>
      )}
    </section>
  );
}

function SavingsBody({
  savings,
  labelId,
  onNewMinutes,
  onPercent,
}: {
  savings: NonNullable<CalculatorView["savings"]>;
  labelId: string;
  onNewMinutes: SavingsPanelProps["onNewMinutes"];
  onPercent: SavingsPanelProps["onPercent"];
}) {
  const { control, result } = savings;
  const { current, proposed } = result;
  const hasUse = current.monthlyKwh > 0;
  const proposedShare = hasUse
    ? (proposed.monthlyKwh / current.monthlyKwh) * 100
    : 0;

  return (
    <>
      <p className="mt-1 text-sm text-ink-muted">
        {control.mode === "time"
          ? "Probá cuánto cambia si lo usás menos tiempo cada día."
          : "Probá una reducción del consumo, por ejemplo con un equipo más eficiente."}
      </p>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <span id={labelId} className="text-sm font-medium text-ink">
            {control.mode === "time"
              ? "Nuevo uso diario"
              : "Reducción del consumo"}
          </span>
          <span className="font-display text-xl font-semibold tabular-nums">
            {control.mode === "time"
              ? formatDuration(control.newMinutes)
              : formatPercent(control.percent)}
          </span>
        </div>
        {control.mode === "time" ? (
          <RangeSlider
            labelledBy={labelId}
            value={control.newMinutes}
            min={0}
            max={control.currentMinutes}
            step={control.step}
            disabled={control.currentMinutes === 0}
            valueText={speakDuration(control.newMinutes)}
            onValueChange={(next) => onNewMinutes(control.currentMinutes, next)}
          />
        ) : (
          <RangeSlider
            labelledBy={labelId}
            value={control.percent}
            min={0}
            max={100}
            step={PERCENT_STEP}
            valueText={`${control.percent} por ciento menos`}
            onValueChange={onPercent}
          />
        )}
        <div
          aria-hidden
          className="flex justify-between text-xs text-ink-muted"
        >
          <span>
            {control.mode === "time" ? formatDuration(0) : formatPercent(0)}
          </span>
          <span>
            {control.mode === "time"
              ? `Hoy: ${formatDuration(control.currentMinutes)}`
              : formatPercent(100)}
          </span>
        </div>
      </div>

      {hasUse ? (
        <>
          <ul
            aria-label="Costo mensual, hoy y con el cambio"
            className="mt-5 space-y-3"
          >
            <ComparisonBar
              label="Hoy"
              value={`${formatCrc(current.monthlyCost)}/mes`}
              share={100}
              tone="current"
            />
            <ComparisonBar
              label="Con el cambio"
              value={`${formatCrc(proposed.monthlyCost)}/mes`}
              share={proposedShare}
              tone="proposed"
            />
          </ul>

          <div className="mt-5 rounded-lg bg-lime p-4 text-ink">
            <p className="text-sm font-medium">Podrías ahorrar</p>
            <output aria-live="polite" className="mt-0.5 block">
              <span className="font-display text-4xl leading-tight font-semibold tracking-tight tabular-nums">
                {formatCrc(result.monthlySaving)}
              </span>{" "}
              <span className="ml-0.5 text-base font-medium">al mes</span>
            </output>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <li>
                <strong className="font-semibold tabular-nums">
                  {formatCrc(result.yearlySaving)}
                </strong>{" "}
                al año
              </li>
              <li>
                <strong className="font-semibold tabular-nums">
                  {formatKwh(result.monthlyKwhSaved)}
                </strong>{" "}
                menos al mes
              </li>
              <li>
                <strong className="font-semibold tabular-nums">
                  {formatPercent(result.percent)}
                </strong>{" "}
                del consumo
              </li>
            </ul>
          </div>
        </>
      ) : (
        <p className="mt-5 rounded-lg bg-sunken p-4 text-sm text-ink">
          Sin consumo actual no hay nada que ahorrar.
        </p>
      )}
    </>
  );
}
