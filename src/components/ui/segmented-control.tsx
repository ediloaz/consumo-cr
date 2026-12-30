"use client";

import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { cx } from "./cx";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

export interface SegmentedControlProps<T extends string> {
  /** Group label, rendered as the fieldset legend. */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * One-of-many choice on native radios: Tab enters the group and the arrow
 * keys move the selection, with no custom key handling.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className={cx("min-w-0", className)}>
      <legend className="mb-1.5 text-sm font-medium text-ink">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-sunken p-1">
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <label key={option.value} className="relative min-w-0">
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={option.value === value}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <span
                className={cx(
                  "flex min-h-control cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-center text-sm font-medium text-ink-muted",
                  "transition-[background-color,color,box-shadow] duration-(--motion-fast) ease-out-soft hover:text-ink",
                  "peer-checked:bg-surface peer-checked:font-semibold peer-checked:text-ink peer-checked:shadow-soft",
                  "outline-offset-2 outline-primary peer-focus-visible:outline-3 peer-focus-visible:outline-solid",
                )}
              >
                {Icon ? (
                  <Icon
                    aria-hidden
                    className="hidden size-4 shrink-0 text-primary min-[25rem]:block"
                  />
                ) : null}
                <span className="leading-tight">{option.label}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
