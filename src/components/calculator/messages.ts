import {
  MAX_DAYS_PER_MONTH,
  MAX_EXTRA_MINUTES,
  MAX_HOURS_PER_DAY,
  MIN_QUANTITY,
} from "@/domain/limits";
import type { UsageField, ValidationErrorCode } from "@/domain/validation";

const ABOVE_MAXIMUM: Partial<Record<UsageField, string>> = {
  hours: `Un día tiene ${MAX_HOURS_PER_DAY} horas como máximo.`,
  minutes: `Hasta ${MAX_EXTRA_MINUTES} minutos; lo demás sumalo en horas.`,
  daysPerMonth: `Un mes tiene ${MAX_DAYS_PER_MONTH} días como máximo.`,
};

/** Error text shown next to a field, in es-CR. */
export function errorMessage(
  code: ValidationErrorCode,
  field?: UsageField,
): string {
  switch (code) {
    case "required":
      return "Escribí un valor.";
    case "notANumber":
      return "Escribí solo un número, por ejemplo 1500 o 7,5.";
    case "negative":
      return "No puede ser negativo.";
    case "notInteger":
      return "Usá un número entero.";
    case "belowMinimum":
      return `Tiene que ser al menos ${MIN_QUANTITY}.`;
    case "aboveMaximum":
      return (field && ABOVE_MAXIMUM[field]) ?? "El valor es demasiado alto.";
    case "dailyTimeExceeded":
      return `Horas y minutos suman más de ${MAX_HOURS_PER_DAY} horas al día.`;
  }
}
