import { formatKwh } from "@/domain/format";
import type { TariffPosition } from "@/domain/tariff";

const numberFormatter = new Intl.NumberFormat("es-CR", {
  maximumFractionDigits: 2,
});

/** A plain es-CR number, e.g. `1 000` or `7,5`. */
export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function split(totalMinutes: number): { hours: number; minutes: number } {
  const rounded = Math.max(Math.round(totalMinutes), 0);
  return { hours: Math.floor(rounded / 60), minutes: rounded % 60 };
}

/** Compact duration, e.g. `6 h`, `6 h 30 min` or `15 min`. */
export function formatDuration(totalMinutes: number): string {
  const { hours, minutes } = split(totalMinutes);
  if (hours === 0) return `${minutes}\u00a0min`;
  return minutes === 0
    ? `${hours}\u00a0h`
    : `${hours}\u00a0h ${minutes}\u00a0min`;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Duration spelled out for screen readers, e.g. `6 horas 30 minutos`. */
export function speakDuration(totalMinutes: number): string {
  const { hours, minutes } = split(totalMinutes);
  const parts = [
    hours > 0 ? plural(hours, "hora", "horas") : null,
    minutes > 0 || hours === 0 ? plural(minutes, "minuto", "minutos") : null,
  ];
  return parts.filter(Boolean).join(" ");
}

/** A tariff block as the schedule names it, e.g. `251 a 370 kWh` or `371 kWh y más`. */
export function blockRange(block: TariffPosition): string {
  return block.upToKwh === null
    ? `${formatKwh(block.fromKwh)} y más`
    : `${block.fromKwh} a ${formatKwh(block.upToKwh)}`;
}
