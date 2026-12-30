"use client";

import { ApplianceIcon } from "@/components/icons/appliance-icon";
import { cx } from "@/components/ui/cx";
import { APPLIANCES } from "@/data/appliances";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

/** The most searched appliances come first and stay visible when collapsed. */
const POPULAR_SLUGS: readonly string[] = [
  "aire-acondicionado",
  "ducha-electrica",
  "refrigeradora",
  "freidora-de-aire",
  "ventilador",
  "computadora-de-escritorio",
  "televisor",
  "lavadora",
];

const ORDERED = [
  ...POPULAR_SLUGS.flatMap((slug) =>
    APPLIANCES.filter((appliance) => appliance.slug === slug),
  ),
  ...APPLIANCES.filter((appliance) => !POPULAR_SLUGS.includes(appliance.slug)),
];

export interface AppliancePickerProps {
  value: string;
  onChange: (slug: string) => void;
  headingId: string;
}

/** Native radio group: Tab enters it and the arrow keys move the choice. */
export function AppliancePicker({
  value,
  onChange,
  headingId,
}: AppliancePickerProps) {
  const [expanded, setExpanded] = useState(false);
  const name = useId();
  const listId = useId();
  const visible = expanded
    ? ORDERED
    : ORDERED.filter(
        (appliance) =>
          POPULAR_SLUGS.includes(appliance.slug) || appliance.slug === value,
      );

  return (
    <fieldset className="min-w-0">
      <legend className="mb-3">
        <h2 id={headingId} className="text-lg font-semibold text-ink">
          Elegí un electrodoméstico
        </h2>
      </legend>
      <div
        id={listId}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4"
      >
        {visible.map((appliance) => (
          <label
            key={appliance.slug}
            className={cx(
              "relative min-w-0",
              appliance.slug === "personalizado" && "col-span-2 sm:col-span-1",
            )}
          >
            <input
              type="radio"
              name={name}
              value={appliance.slug}
              checked={appliance.slug === value}
              onChange={() => onChange(appliance.slug)}
              className="peer sr-only"
            />
            <span
              className={cx(
                "flex h-full min-h-14 cursor-pointer items-center gap-2 rounded-lg bg-surface p-2 pr-2.5 ring-1 ring-line ring-inset md:flex-col md:items-start md:gap-2 md:p-3",
                "transition-[background-color,box-shadow,color] duration-(--motion-fast) ease-out-soft hover:ring-line-strong",
                "peer-checked:bg-primary-soft peer-checked:ring-2 peer-checked:ring-primary",
                "outline-offset-2 outline-primary peer-focus-visible:outline-3 peer-focus-visible:outline-solid",
              )}
            >
              <span
                className={cx(
                  "grid size-8 shrink-0 place-items-center rounded-md transition-[background-color,color] duration-(--motion-fast)",
                  appliance.slug === value
                    ? "bg-primary text-on-primary"
                    : "bg-sunken text-primary",
                )}
              >
                <ApplianceIcon name={appliance.icon} className="size-5" />
              </span>
              <span className="min-w-0 text-sm leading-snug font-medium text-ink">
                {appliance.name}
              </span>
            </span>
          </label>
        ))}
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded((open) => !open)}
        className="mt-2 inline-flex min-h-control items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-primary transition-colors duration-(--motion-fast) hover:bg-primary-soft hover:text-on-primary-soft"
      >
        {expanded ? "Ver menos" : `Ver los ${APPLIANCES.length} equipos`}
        <ChevronDown
          aria-hidden
          className={cx(
            "size-4 transition-transform duration-(--motion-base) ease-out-soft",
            expanded && "rotate-180",
          )}
        />
      </button>
    </fieldset>
  );
}
