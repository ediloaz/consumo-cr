import { ApplianceIcon } from "@/components/icons/appliance-icon";
import { cx } from "@/components/ui/cx";
import { formatCrc, formatKwh } from "@/domain/format";
import type { UsageInput } from "@/domain/types";
import { dailyHoursOf } from "@/domain/usage";
import { formatDuration, formatNumber } from "./display";
import type { CalculatorView } from "./state";

export const RESULTS_ID = "resultados";

export function usageSummary(usage: UsageInput): string {
  const parts =
    usage.mode === "power"
      ? [
          `${formatNumber(usage.watts)} W`,
          `${formatDuration(dailyHoursOf(usage.hours, usage.minutes) * 60)} al día`,
          `${formatNumber(usage.daysPerMonth)} ${usage.daysPerMonth === 1 ? "día" : "días"} al mes`,
        ]
      : [`${formatKwh(usage.monthlyKwh)}/mes de etiqueta`];
  if (usage.quantity !== 1)
    parts.unshift(`${formatNumber(usage.quantity)} equipos`);
  return parts.join(" · ");
}

function Stat({
  label,
  value,
  wide = false,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={cx("bg-night-raised px-4 py-3", wide && "col-span-2")}>
      <dt className="text-xs font-medium text-night-muted">{label}</dt>
      <dd className="mt-0.5 font-display text-xl font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
    </div>
  );
}

/** Monthly cost as the protagonist, then year, energy, day and hour. */
export function ResultsPanel({
  view,
  headingId,
}: {
  view: CalculatorView;
  headingId: string;
}) {
  const { result, usage, appliance } = view;
  return (
    <section
      id={RESULTS_ID}
      aria-labelledby={headingId}
      className="scroll-mt-4 rounded-xl bg-night p-5 text-white shadow-panel sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2
          id={headingId}
          className="font-sans text-sm font-medium tracking-normal text-night-muted"
        >
          Costo mensual estimado
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-night-muted">
          <ApplianceIcon name={appliance.icon} className="size-4 text-lime" />
          {appliance.name}
        </span>
      </div>

      <output aria-live="polite" className="mt-3 block">
        {result ? (
          <>
            <span className="font-display text-[clamp(2.75rem,11vw,4.25rem)] leading-none font-semibold tracking-tight tabular-nums">
              {formatCrc(result.monthlyCost)}
            </span>{" "}
            <span className="ml-1 text-base font-medium text-night-muted">
              al mes
            </span>
          </>
        ) : (
          <span className="font-display text-[clamp(2.75rem,11vw,4.25rem)] leading-none font-semibold text-night-muted">
            <span aria-hidden>—</span>
            <span className="sr-only">Sin resultado</span>
          </span>
        )}
      </output>

      {result && usage ? (
        <>
          <p className="mt-3 text-sm text-night-muted">{usageSummary(usage)}</p>
          <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-night-line">
            <Stat
              label="Al año"
              value={formatCrc(result.yearlyCost)}
              wide={result.hourlyCost === null}
            />
            <Stat label="Energía al mes" value={formatKwh(result.monthlyKwh)} />
            <Stat label="Por día de uso" value={formatCrc(result.dailyCost)} />
            {result.hourlyCost !== null ? (
              <Stat
                label="Por hora de uso"
                value={formatCrc(result.hourlyCost)}
              />
            ) : null}
          </dl>
        </>
      ) : (
        <p className="mt-4 rounded-lg bg-night-raised p-4 text-sm text-white">
          Revisá los datos marcados para ver el resultado.
        </p>
      )}
    </section>
  );
}
