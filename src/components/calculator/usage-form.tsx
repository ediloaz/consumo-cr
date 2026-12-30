"use client";

import { ApplianceIcon } from "@/components/icons/appliance-icon";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "@/components/ui/external-link";
import { NumberField } from "@/components/ui/number-field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  MAX_DAYS_PER_MONTH,
  MAX_EXTRA_MINUTES,
  MAX_HOURS_PER_DAY,
} from "@/domain/limits";
import type { UsageMode } from "@/domain/types";
import type { UsageField } from "@/domain/validation";
import { Gauge, Info, RotateCcw, Tag } from "lucide-react";
import { formatNumber } from "./display";
import { errorMessage } from "./messages";
import {
  fieldNumber,
  toFieldText,
  type CalculatorState,
  type CalculatorView,
} from "./state";

const MODE_OPTIONS = [
  { value: "power", label: "Potencia", icon: Gauge },
  { value: "monthlyKwh", label: "kWh mensuales", icon: Tag },
] as const;

const LINK = "font-medium text-primary hover:text-primary-hover";
const ARESEP_URL = "https://aresep.go.cr/electricidad/tarifas/";
const CNFL_CALCULATOR_URL =
  "https://www.cnfl.go.cr/interes/eficiencia-energetica/servicios-de-sensibilizacion-ee/calculadora-energetica";

export interface UsageFormProps {
  state: CalculatorState;
  view: CalculatorView;
  headingId: string;
  onField: (field: UsageField, text: string) => void;
  onMode: (mode: UsageMode) => void;
  onPrice: (text: string) => void;
  onReset: () => void;
}

function sliderValue(text: string, max: number): number {
  const value = fieldNumber(text);
  return value === null ? 0 : Math.min(Math.max(value, 0), max);
}

function plural(value: number, one: string, many: string): string {
  return `${formatNumber(value)} ${value === 1 ? one : many}`;
}

export function UsageForm({
  state,
  view,
  headingId,
  onField,
  onMode,
  onPrice,
  onReset,
}: UsageFormProps) {
  const { appliance, errors } = view;
  const { fields } = state;
  const fieldError = (field: UsageField) => {
    const code = errors[field];
    return code ? errorMessage(code, field) : undefined;
  };
  const range = (
    field: UsageField,
    max: number,
    step: number,
    unit: [string, string],
  ) => {
    const value = sliderValue(fields[field], max);
    return {
      value,
      min: 0,
      max,
      step,
      valueText: plural(value, unit[0], unit[1]),
      onValueChange: (next: number) => onField(field, toFieldText(next)),
      className: "mt-1",
    };
  };

  return (
    <div className="rounded-xl bg-surface p-4 shadow-soft ring-1 ring-line sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={headingId} className="text-lg font-semibold text-ink">
          ¿Cómo lo usás?
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken py-1 pr-3 pl-2 text-sm font-medium text-ink">
          <ApplianceIcon
            name={appliance.icon}
            className="size-4 text-primary"
          />
          {appliance.name}
        </span>
      </div>

      <SegmentedControl
        label="Calcular con"
        options={MODE_OPTIONS}
        value={state.mode}
        onChange={onMode}
      />

      {appliance.cyclingCompressor ? (
        <p className="mt-4 flex gap-2.5 rounded-lg bg-primary-soft p-3 text-sm text-on-primary-soft">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            La potencia de la etiqueta no es un consumo constante: el compresor
            se enciende y se apaga. Si tu equipo trae etiqueta energética, sus
            kWh mensuales dan una estimación más fiel.
          </span>
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4">
        {state.mode === "power" ? (
          <>
            <NumberField
              label="Potencia"
              unit="W"
              unitName="watts"
              inputMode="decimal"
              value={fields.watts}
              onValueChange={(text) => onField("watts", text)}
              error={fieldError("watts")}
              hint="Está en la etiqueta o en la placa."
            />
            <NumberField
              label="Cantidad"
              unit={fields.quantity.trim() === "1" ? "equipo" : "equipos"}
              unitName="equipos"
              inputMode="numeric"
              value={fields.quantity}
              onValueChange={(text) => onField("quantity", text)}
              error={fieldError("quantity")}
            />
            <NumberField
              label="Horas al día"
              unit="h"
              unitName="horas"
              inputMode="decimal"
              value={fields.hours}
              onValueChange={(text) => onField("hours", text)}
              error={fieldError("hours")}
              range={range("hours", MAX_HOURS_PER_DAY, 0.5, ["hora", "horas"])}
            />
            <NumberField
              label="Minutos adicionales"
              unit="min"
              unitName="minutos"
              inputMode="decimal"
              value={fields.minutes}
              onValueChange={(text) => onField("minutes", text)}
              error={fieldError("minutes")}
              range={range("minutes", MAX_EXTRA_MINUTES, 1, [
                "minuto",
                "minutos",
              ])}
            />
            <NumberField
              label="Días al mes"
              unit="días"
              unitName="días"
              inputMode="numeric"
              value={fields.daysPerMonth}
              onValueChange={(text) => onField("daysPerMonth", text)}
              error={fieldError("daysPerMonth")}
              range={range("daysPerMonth", MAX_DAYS_PER_MONTH, 1, [
                "día",
                "días",
              ])}
            />
          </>
        ) : (
          <>
            <NumberField
              label="Consumo de la etiqueta"
              unit="kWh/mes"
              unitName="kilovatios hora al mes, por equipo"
              inputMode="decimal"
              value={fields.monthlyKwh}
              onValueChange={(text) => onField("monthlyKwh", text)}
              error={fieldError("monthlyKwh")}
              hint="Está en la etiqueta energética, por equipo."
            />
            <NumberField
              label="Cantidad"
              unit={fields.quantity.trim() === "1" ? "equipo" : "equipos"}
              unitName="equipos"
              inputMode="numeric"
              value={fields.quantity}
              onValueChange={(text) => onField("quantity", text)}
              error={fieldError("quantity")}
            />
          </>
        )}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <NumberField
          label="Tarifa de ejemplo"
          unit="₡/kWh"
          unitName="colones por kilovatio hora"
          inputMode="decimal"
          value={state.price}
          onValueChange={onPrice}
          error={view.priceError ? errorMessage(view.priceError) : undefined}
          controlClassName="max-w-[calc(50%-0.375rem)] sm:max-w-[calc(50%-0.5rem)]"
          hint={
            <>
              No es una tarifa oficial vigente. Podés consultar el precio del
              kWh en tu recibo eléctrico o en las tarifas oficiales de tu
              empresa distribuidora.{" "}
              <ExternalLink href={ARESEP_URL} className={LINK}>
                Tarifas de ARESEP
              </ExternalLink>{" "}
              ·{" "}
              <ExternalLink href={CNFL_CALCULATOR_URL} className={LINK}>
                Calculadora energética de la CNFL
              </ExternalLink>
            </>
          }
        />
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">
          Valores iniciales estimados con datos de{" "}
          <ExternalLink href={appliance.source.url} className="hover:text-ink">
            {appliance.source.label}
          </ExternalLink>
          .
        </p>
        <Button
          variant="secondary"
          onClick={onReset}
          className="self-start sm:self-auto"
        >
          <RotateCcw aria-hidden />
          Restablecer
        </Button>
      </div>
    </div>
  );
}
