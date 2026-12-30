import { getAppliance } from "@/data/appliances";
import { formatCrc, formatPercent } from "./format";
import { simulateSavings } from "./savings";
import { calculateApplianceCost, resolveTariff } from "./tariff";
import type {
  ApplianceConfig,
  SavingsTarget,
  Tariff,
  UsageInput,
} from "./types";
import { dailyHoursOf } from "./usage";

// A message reads "de 1000 W", as people write it; from 10 000 up it groups.
const textNumber = new Intl.NumberFormat("es-CR", {
  maximumFractionDigits: 2,
  useGrouping: "min2",
});

function formatNumber(value: number): string {
  return textNumber.format(value);
}

// Small counts read better in words, as in "dos horas diarias".
const NUMBER_WORDS: Readonly<Record<number, string>> = {
  2: "dos",
  3: "tres",
  4: "cuatro",
  5: "cinco",
  6: "seis",
  7: "siete",
  8: "ocho",
  9: "nueve",
  10: "diez",
};

/** `oneWord` agrees with the noun: "una hora", "un minuto". */
function count(value: number, one: string, many: string, oneWord: string) {
  if (value === 1) return `${oneWord} ${one}`;
  return `${NUMBER_WORDS[value] ?? formatNumber(value)} ${many}`;
}

/** A daily reduction in words, e.g. `dos horas diarias` or `una hora y 30 minutos diarios`. */
function dailyReduction(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hoursText = hours > 0 ? count(hours, "hora", "horas", "una") : "";
  const minutesText =
    minutes > 0 ? count(minutes, "minuto", "minutos", "un") : "";
  const words = [hoursText, minutesText].filter(Boolean).join(" y ");
  // The adjective agrees with the last noun: "un minuto diario", "dos horas diarias".
  const daily =
    minutes > 0
      ? minutes === 1
        ? "diario"
        : "diarios"
      : hours === 1
        ? "diaria"
        : "diarias";
  return `${words} ${daily}`;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase("es-CR") + text.slice(1);
}

function subject(name: string, usage: UsageInput): string {
  const power =
    usage.mode === "power" ? ` de ${formatNumber(usage.watts)} W` : "";
  return usage.quantity === 1
    ? `Mi ${name}${power} consume`
    : `Mis ${formatNumber(usage.quantity)} unidades de ${name}${power} consumen`;
}

/** The second line, only when the simulated change actually saves something. */
function savingsLine(
  usage: UsageInput,
  target: SavingsTarget | undefined,
  tariff: Tariff,
  baseKwh: number,
): string | null {
  if (!target) return null;
  const { yearlySaving } = simulateSavings(usage, target, tariff, baseKwh);
  if (Math.round(yearlySaving) < 1) return null;
  const amount = `podría ahorrar ${formatCrc(yearlySaving)} al año.`;

  if (target.mode === "percent")
    return `Si reduzco su consumo un ${formatPercent(target.percent)}, ${amount}`;
  if (usage.mode !== "power") return null;
  const current = dailyHoursOf(usage.hours, usage.minutes) * 60;
  const proposed = target.hours * 60 + target.minutes;
  const cut = Math.round(current - Math.min(Math.max(proposed, 0), current));
  return cut >= 1
    ? `Si reduzco su uso ${dailyReduction(cut)}, ${amount}`
    : null;
}

/**
 * The message to share one appliance: its monthly cost, the saving when a
 * reduction is simulated, and the site address. Amounts are billed on
 * `baseKwh`, the base the calculator shows them on; nothing of the household
 * goes in the text.
 */
export function buildShareText(
  config: ApplianceConfig,
  siteUrl: string,
  baseKwh = 0,
): string {
  const { usage } = config;
  const tariff = resolveTariff(config.tariff);
  const name = lowerFirst(
    getAppliance(config.applianceSlug)?.name ?? "electrodoméstico",
  );
  const { monthlyCost } = calculateApplianceCost(usage, tariff, baseKwh);
  return [
    `${subject(name, usage)} aproximadamente ${formatCrc(monthlyCost)} al mes.`,
    savingsLine(usage, config.savingsTarget, tariff, baseKwh),
    `Calculá el consumo de tus electrodomésticos en: ${siteUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}
