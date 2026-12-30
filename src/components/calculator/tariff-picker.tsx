"use client";

import { cx } from "@/components/ui/cx";
import { ExternalLink } from "@/components/ui/external-link";
import { NumberField } from "@/components/ui/number-field";
import {
  DISTRIBUTORS,
  TYPICAL_HOUSEHOLD_SOURCE,
  type Distributor,
} from "@/data/tariffs";
import { formatDate, formatKwh, formatPricePerKwh } from "@/domain/format";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { blockRange } from "./display";
import { errorMessage } from "./messages";
import type { BillPosition, CalculatorView } from "./state";

/** The distributors with the most customers stay visible when collapsed. */
const FEATURED_IDS: readonly string[] = ["cnfl", "ice", "jasec"];

/** Radio value of the hand-typed rate; no distributor uses it. */
const OTHER = "otra";

const LINK = "font-medium text-primary hover:text-primary-hover";
const ARESEP_URL = "https://aresep.go.cr/electricidad/tarifas/";
const CNFL_CALCULATOR_URL =
  "https://www.cnfl.go.cr/interes/eficiencia-energetica/servicios-de-sensibilizacion-ee/calculadora-energetica";

export interface TariffPickerProps {
  view: CalculatorView;
  distributorId: string | null;
  price: string;
  onDistributor: (distributorId: string | null) => void;
  onPrice: (text: string) => void;
}

function Choice({
  name,
  value,
  label,
  checked,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="relative min-w-0">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        className={cx(
          "flex min-h-control cursor-pointer items-center justify-center rounded-lg bg-surface px-2 text-center text-sm leading-tight font-medium text-ink ring-1 ring-line ring-inset",
          "transition-[background-color,box-shadow] duration-(--motion-fast) ease-out-soft hover:ring-line-strong",
          "peer-checked:bg-primary-soft peer-checked:font-semibold peer-checked:ring-2 peer-checked:ring-primary",
          "outline-offset-2 outline-primary peer-focus-visible:outline-3 peer-focus-visible:outline-solid",
        )}
      >
        {label}
      </span>
    </label>
  );
}

/** Where the appliance lands in the blocks, on the base it is billed on. */
function PositionNote({
  view,
  position,
}: {
  view: CalculatorView;
  position: BillPosition;
}) {
  const { base } = view;
  const { block, totalKwh } = position;
  return (
    <p className="mt-3 border-t border-line pt-3">
      {base.fromHousehold ? (
        <>Con el resto de Mi hogar ({formatKwh(base.kWh)} al mes)</>
      ) : (
        <>
          Sobre un hogar típico de {formatKwh(base.kWh)} al mes (
          <ExternalLink href={TYPICAL_HOUSEHOLD_SOURCE.url} className={LINK}>
            el promedio que usa ARESEP
          </ExternalLink>
          )
        </>
      )}
      , este equipo lleva el consumo a{" "}
      <strong className="font-semibold">{formatKwh(totalKwh)}</strong> al mes:{" "}
      {block.pricePerKwh > 0 ? (
        <>
          el kWh adicional te cuesta{" "}
          <strong className="font-semibold tabular-nums">
            {formatPricePerKwh(block.pricePerKwh)}
          </strong>
          , en el bloque de {blockRange(block)}.
        </>
      ) : (
        <>
          queda dentro del cargo mínimo de los primeros{" "}
          {formatKwh(block.upToKwh ?? 0)}.
        </>
      )}
    </p>
  );
}

function DistributorDetails({
  distributor,
  view,
}: {
  distributor: Distributor;
  view: CalculatorView;
}) {
  return (
    <div className="mt-4 rounded-lg bg-sunken p-3 text-sm text-ink sm:p-4">
      <p className="font-semibold">{distributor.fullName}</p>
      <p className="mt-1 text-xs text-ink-muted">
        Tarifa residencial. No incluye la residencial horaria ni la prepago.
      </p>
      <p className="mt-1 text-xs text-ink-muted">
        Vigente del {formatDate(distributor.validFrom)} al{" "}
        {formatDate(distributor.validTo)} ·{" "}
        <ExternalLink href={distributor.source.url} className={LINK}>
          Resolución {distributor.resolution}
        </ExternalLink>
      </p>
      {view.position ? (
        <PositionNote view={view} position={view.position} />
      ) : null}
    </div>
  );
}

/**
 * The tariff: a distributor's residential tariff, billed by blocks, or a flat
 * rate typed by hand. Native radios, like the appliance picker.
 */
export function TariffPicker({
  view,
  distributorId,
  price,
  onDistributor,
  onPrice,
}: TariffPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const name = useId();
  const listId = useId();
  const visible = DISTRIBUTORS.filter(
    (distributor) =>
      expanded ||
      FEATURED_IDS.includes(distributor.id) ||
      distributor.id === distributorId,
  );
  const hidden = DISTRIBUTORS.length - FEATURED_IDS.length;

  return (
    <div>
      <fieldset className="min-w-0">
        <legend className="mb-1.5 text-sm font-medium text-ink">
          Tu distribuidora eléctrica
        </legend>
        <div id={listId} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {visible.map((distributor) => (
            <Choice
              key={distributor.id}
              name={name}
              value={distributor.id}
              label={distributor.name}
              checked={distributor.id === distributorId}
              onChange={() => onDistributor(distributor.id)}
            />
          ))}
          <Choice
            name={name}
            value={OTHER}
            label="Otra"
            checked={distributorId === null}
            onChange={() => onDistributor(null)}
          />
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((open) => !open)}
          className="mt-2 inline-flex min-h-control items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-primary transition-colors duration-(--motion-fast) hover:bg-primary-soft hover:text-on-primary-soft"
        >
          {expanded ? "Menos distribuidoras" : `Más distribuidoras (${hidden})`}
          <ChevronDown
            aria-hidden
            className={cx(
              "size-4 transition-transform duration-(--motion-base) ease-out-soft",
              expanded && "rotate-180",
            )}
          />
        </button>
      </fieldset>

      {view.distributor ? (
        <DistributorDetails distributor={view.distributor} view={view} />
      ) : (
        <NumberField
          className="mt-4"
          label="Precio por kWh"
          unit="₡/kWh"
          unitName="colones por kilovatio hora"
          inputMode="decimal"
          value={price}
          onValueChange={onPrice}
          error={view.priceError ? errorMessage(view.priceError) : undefined}
          hint="Un solo precio para todo el consumo, sin bloques."
          controlClassName="max-w-[calc(50%-0.375rem)] sm:max-w-[calc(50%-0.5rem)]"
        />
      )}

      <p className="mt-3 text-xs text-ink-muted">
        Podés consultar el precio del kWh en tu recibo eléctrico o en las
        tarifas oficiales de tu empresa distribuidora.{" "}
        <ExternalLink href={ARESEP_URL} className={LINK}>
          Tarifas de ARESEP
        </ExternalLink>{" "}
        ·{" "}
        <ExternalLink href={CNFL_CALCULATOR_URL} className={LINK}>
          Calculadora energética de la CNFL
        </ExternalLink>
      </p>
    </div>
  );
}
