const LOCALE = "es-CR";

const crcFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "CRC",
  maximumFractionDigits: 0,
});

const kwhFormatter = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat(LOCALE, {
  style: "percent",
  maximumFractionDigits: 1,
});

// Non-finite values show as 0, and `+ 0` keeps -0 from printing a minus sign.
function displayable(value: number): number {
  return Number.isFinite(value) ? value + 0 : 0;
}

/** Colones without decimals, e.g. `₡24 000` (es-CR groups with a non-breaking space). */
export function formatCrc(value: number): string {
  // Round first so a tiny negative such as -0.4 does not print as "-₡0".
  return crcFormatter.format(Math.round(displayable(value)) + 0);
}

/** Plain number with up to 2 decimals, e.g. `37,5`. */
export function formatKwhValue(value: number): string {
  return kwhFormatter.format(displayable(value));
}

/** Energy with its unit, e.g. `37,5 kWh`. */
export function formatKwh(value: number): string {
  return `${formatKwhValue(value)}\u00a0kWh`;
}

/** A 0–100 share with up to 1 decimal, e.g. `12,5%`. */
export function formatPercent(value: number): string {
  return percentFormatter.format(displayable(value) / 100);
}
