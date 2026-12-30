"use client";

import { formatCrc } from "@/domain/format";
import { costBase } from "@/domain/tariff";
import type { CostBase } from "@/domain/types";
import { ArrowDown } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import { AppliancePicker } from "./appliance-picker";
import { ResultsPanel } from "./results-panel";
import { SavingsPanel } from "./savings-panel";
import {
  deriveView,
  initialState,
  resetAppliance,
  selectAppliance,
  setCutPercent,
  setDistributor,
  setField,
  setMode,
  setNewMinutes,
  type CalculatorConfig,
  type CalculatorState,
} from "./state";
import { UsageForm } from "./usage-form";

export interface CalculatorProps {
  /** Where the calculator starts. To load another one later, change its `key`. */
  initialConfig: CalculatorConfig;
  /** Every edit reports the valid configuration, or `null` while a field has an error. */
  onConfigChange?: (config: CalculatorConfig | null) => void;
  /** What to do with the result (save it, share it), below the savings. */
  actions?: ReactNode;
  /** What the appliance is billed on top of; a typical home by default. */
  base?: CostBase;
}

const TYPICAL_BASE = costBase(0);

export function Calculator({
  initialConfig,
  onConfigChange,
  actions,
  base = TYPICAL_BASE,
}: CalculatorProps) {
  const [state, setState] = useState(() => initialState(initialConfig));
  const view = useMemo(() => deriveView(state, base), [state, base]);
  const ids = {
    picker: useId(),
    usage: useId(),
    results: useId(),
    savings: useId(),
  };

  // Changes go through event handlers only: the result is derived while
  // rendering, and the parent hears about it in the same event.
  function update(next: CalculatorState) {
    setState(next);
    onConfigChange?.(deriveView(next).config);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-8">
      <div className="min-w-0 space-y-5">
        <section aria-labelledby={ids.picker}>
          <AppliancePicker
            headingId={ids.picker}
            value={state.applianceSlug}
            onChange={(slug) => update(selectAppliance(state, slug))}
          />
        </section>

        <section aria-labelledby={ids.usage}>
          <UsageForm
            headingId={ids.usage}
            state={state}
            view={view}
            onField={(field, text) => update(setField(state, field, text))}
            onMode={(mode) => update(setMode(state, mode))}
            onDistributor={(id) => update(setDistributor(state, id))}
            onPrice={(text) => update({ ...state, price: text })}
            onReset={() => update(resetAppliance(state))}
          />
        </section>

        {/*
         * Keeps the monthly cost in sight while the form scrolls on small
         * screens. Visual only: the results panel below says the same, and
         * taps go through to the field underneath.
         */}
        <div
          aria-hidden
          className="pointer-events-none sticky bottom-3 z-10 lg:hidden"
        >
          <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-night px-4 py-2 text-white shadow-panel">
            <span className="text-xs font-medium text-night-muted">
              Costo mensual estimado
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="font-display text-xl font-semibold tracking-tight tabular-nums">
                {view.result ? formatCrc(view.result.monthlyCost) : "—"}
              </span>
              <ArrowDown className="size-4 text-lime" />
            </span>
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-5 lg:sticky lg:top-6">
        <ResultsPanel headingId={ids.results} view={view} />
        <SavingsPanel
          headingId={ids.savings}
          view={view}
          onNewMinutes={(current, next) =>
            update(setNewMinutes(state, current, next))
          }
          onPercent={(percent) => update(setCutPercent(state, percent))}
        />
        {actions}
        <p className="px-1 text-xs text-ink-muted">
          Los resultados son estimaciones basadas en los datos ingresados. El
          costo real puede variar según la tarifa de tu distribuidora, los
          bloques de consumo, los impuestos, otros cargos y el funcionamiento
          efectivo de cada electrodoméstico.
        </p>
      </div>
    </div>
  );
}
