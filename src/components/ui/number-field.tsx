"use client";

import { CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cx } from "./cx";
import { RangeSlider, type RangeSliderProps } from "./range-slider";

export interface NumberFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Short unit shown inside the field (e.g. "W"). */
  unit: string;
  /** Unit spelled out for screen readers (e.g. "watts"). */
  unitName: string;
  /** `decimal` shows the comma key on mobile; `numeric` is for whole numbers. */
  inputMode: "decimal" | "numeric";
  error?: string;
  hint?: ReactNode;
  /** Optional slider bound to the same value, named by the same label. */
  range?: Omit<RangeSliderProps, "labelledBy" | "label">;
  className?: string;
  /** Width of the input box alone, so a hint can use the full row. */
  controlClassName?: string;
}

/**
 * Text input with numeric keyboard. It stays `type="text"` so a comma decimal
 * ("7,5") is kept as typed; validation lives in the domain layer.
 */
export function NumberField({
  label,
  value,
  onValueChange,
  unit,
  unitName,
  inputMode,
  error,
  hint,
  range,
  className,
  controlClassName,
}: NumberFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = cx(hint ? hintId : null, error ? errorId : null);

  return (
    <div className={cx("min-w-0", className)}>
      <label
        id={labelId}
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-ink"
      >
        {label}
        <span className="sr-only"> (en {unitName})</span>
      </label>
      <div
        className={cx(
          "flex min-h-control items-center rounded-md bg-surface ring-1 ring-inset",
          "transition-[box-shadow] duration-(--motion-fast) focus-within:ring-2",
          error
            ? "ring-danger focus-within:ring-danger"
            : "ring-line-strong focus-within:ring-primary",
          controlClassName,
        )}
      >
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className="h-control w-full min-w-0 rounded-md bg-transparent pl-3 text-base font-medium text-ink tabular-nums outline-none"
        />
        <span
          aria-hidden
          className="pr-3 pl-1 text-sm font-medium whitespace-nowrap text-ink-muted"
        >
          {unit}
        </span>
      </div>
      {range ? <RangeSlider {...range} labelledBy={labelId} /> : null}
      {hint ? (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      <p
        id={errorId}
        aria-live="polite"
        className={cx(
          "flex items-start gap-1.5 text-sm font-medium text-danger",
          error ? "mt-1.5" : "sr-only",
        )}
      >
        {error ? (
          <>
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {error}
          </>
        ) : null}
      </p>
    </div>
  );
}
