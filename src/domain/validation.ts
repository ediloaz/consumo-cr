import {
  MAX_DAYS_PER_MONTH,
  MAX_EXTRA_MINUTES,
  MAX_HOURS_PER_DAY,
  MIN_QUANTITY,
} from "./limits";
import type { MonthlyKwhUsage, PowerUsage, UsageInput } from "./types";

/** What a form field holds: the text typed, or a number from a slider. */
export type FieldValue = string | number;

export type UsageDraft =
  | ({ mode: "power" } & Record<Exclude<keyof PowerUsage, "mode">, FieldValue>)
  | ({ mode: "monthlyKwh" } & Record<
      Exclude<keyof MonthlyKwhUsage, "mode">,
      FieldValue
    >);

export type UsageField =
  "watts" | "quantity" | "hours" | "minutes" | "daysPerMonth" | "monthlyKwh";

export type ValidationErrorCode =
  | "required"
  | "notANumber"
  | "negative"
  | "notInteger"
  | "belowMinimum"
  | "aboveMaximum"
  /** Hours plus minutes go past a full day. */
  | "dailyTimeExceeded";

export type UsageErrors = Partial<Record<UsageField, ValidationErrorCode>>;

export type UsageValidation =
  { ok: true; value: UsageInput } | { ok: false; errors: UsageErrors };

export type NumberValidation =
  { ok: true; value: number } | { ok: false; error: ValidationErrorCode };

interface FieldRule {
  integer?: boolean;
  min?: number;
  max?: number;
}

const RULES: Record<UsageField, FieldRule> = {
  watts: {},
  monthlyKwh: {},
  quantity: { integer: true, min: MIN_QUANTITY },
  hours: { max: MAX_HOURS_PER_DAY },
  minutes: { max: MAX_EXTRA_MINUTES },
  daysPerMonth: { integer: true, max: MAX_DAYS_PER_MONTH },
};

// Plain decimals only; a comma is accepted as decimal separator (es-CR keyboards).
const DECIMAL_PATTERN = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;

function parseNumber(value: FieldValue): NumberValidation {
  if (typeof value === "number") {
    return Number.isFinite(value)
      ? { ok: true, value }
      : { ok: false, error: "notANumber" };
  }
  const text = value.trim();
  if (text === "") return { ok: false, error: "required" };
  if (!DECIMAL_PATTERN.test(text)) return { ok: false, error: "notANumber" };
  // Hundreds of digits still match the pattern but overflow to Infinity.
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number)
    ? { ok: true, value: number }
    : { ok: false, error: "notANumber" };
}

function validateNumber(value: FieldValue, rule: FieldRule): NumberValidation {
  const parsed = parseNumber(value);
  if (!parsed.ok) return parsed;
  // `+ 0` turns -0 into 0 so it never reaches the UI as "-0".
  const number = parsed.value + 0;
  if (number < 0) return { ok: false, error: "negative" };
  if (rule.integer && !Number.isInteger(number))
    return { ok: false, error: "notInteger" };
  if (rule.min !== undefined && number < rule.min)
    return { ok: false, error: "belowMinimum" };
  if (rule.max !== undefined && number > rule.max)
    return { ok: false, error: "aboveMaximum" };
  return { ok: true, value: number };
}

function validateFields<F extends UsageField>(
  draft: Record<F, FieldValue>,
  fields: readonly F[],
): { values: Partial<Record<F, number>>; errors: UsageErrors } {
  const values: Partial<Record<F, number>> = {};
  const errors: UsageErrors = {};
  for (const field of fields) {
    const result = validateNumber(draft[field], RULES[field]);
    if (result.ok) values[field] = result.value;
    else errors[field] = result.error;
  }
  return { values, errors };
}

const POWER_FIELDS = [
  "watts",
  "quantity",
  "hours",
  "minutes",
  "daysPerMonth",
] as const;
const MONTHLY_KWH_FIELDS = ["monthlyKwh", "quantity"] as const;

/** Normalizes a form draft into a usage, or reports one error code per invalid field. */
export function validateUsage(draft: UsageDraft): UsageValidation {
  if (draft.mode === "monthlyKwh") {
    const { values, errors } = validateFields(draft, MONTHLY_KWH_FIELDS);
    const { monthlyKwh, quantity } = values;
    if (monthlyKwh === undefined || quantity === undefined)
      return { ok: false, errors };
    return { ok: true, value: { mode: "monthlyKwh", monthlyKwh, quantity } };
  }

  const { values, errors } = validateFields(draft, POWER_FIELDS);
  const { watts, quantity, hours, minutes, daysPerMonth } = values;
  if (
    hours !== undefined &&
    minutes !== undefined &&
    hours + minutes / 60 > MAX_HOURS_PER_DAY
  ) {
    errors.minutes = "dailyTimeExceeded";
  }
  if (
    Object.keys(errors).length > 0 ||
    watts === undefined ||
    quantity === undefined ||
    hours === undefined ||
    minutes === undefined ||
    daysPerMonth === undefined
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: { mode: "power", watts, quantity, hours, minutes, daysPerMonth },
  };
}

/** Validates the ₡/kWh rate: any finite number from 0 up, decimals allowed. */
export function validatePricePerKwh(value: FieldValue): NumberValidation {
  return validateNumber(value, {});
}
