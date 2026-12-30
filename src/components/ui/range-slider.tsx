"use client";

import type { CSSProperties } from "react";
import { cx } from "./cx";

export interface RangeSliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onValueChange: (value: number) => void;
  /** Spoken value, with its unit (e.g. "6 horas"). */
  valueText: string;
  /** Accessible name: a visible label's id, or a plain label. */
  labelledBy?: string;
  label?: string;
  disabled?: boolean;
  className?: string;
}

/** Native `input type="range"`: arrows, Home/End and PageUp/PageDown work out of the box. */
export function RangeSlider({
  value,
  min,
  max,
  step,
  onValueChange,
  valueText,
  labelledBy,
  label,
  disabled = false,
  className,
}: RangeSliderProps) {
  const span = max - min;
  const fill = span > 0 ? ((value - min) / span) * 100 : 0;
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      aria-valuetext={valueText}
      onChange={(event) => onValueChange(Number(event.target.value))}
      className={cx("range-input block", className)}
      style={{ "--range-fill": `${fill}%` } as CSSProperties}
    />
  );
}
