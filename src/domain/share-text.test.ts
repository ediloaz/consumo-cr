import { describe, expect, it } from "vitest";
import { formatCrc } from "./format";
import { simulateSavings } from "./savings";
import { buildShareText } from "./share-text";
import { calculateApplianceCost, resolveTariff } from "./tariff";
import type { ApplianceConfig, PowerUsage } from "./types";

const SITE = "https://consumo.ediloaz.com";

// es-CR groups thousands with a non-breaking space: compare with plain spaces.
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

const AIR_USAGE: PowerUsage = {
  mode: "power",
  watts: 1000,
  quantity: 1,
  hours: 8,
  minutes: 0,
  daysPerMonth: 30,
};

const air = (overrides: Partial<ApplianceConfig> = {}): ApplianceConfig => ({
  applianceSlug: "aire-acondicionado",
  usage: AIR_USAGE,
  tariff: { kind: "flat", pricePerKwh: 100 },
  ...overrides,
});

const text = (config: ApplianceConfig) => plain(buildShareText(config, SITE));

describe("buildShareText", () => {
  it("1000 W for 8 h, cut to 6 h: the message of the example, word for word", () => {
    expect(
      text(air({ savingsTarget: { mode: "time", hours: 6, minutes: 0 } })),
    ).toBe(
      [
        "Mi aire acondicionado de 1000 W consume aproximadamente ₡24 000 al mes.",
        "Si reduzco su uso dos horas diarias, podría ahorrar ₡72 000 al año.",
        "Calculá el consumo de tus electrodomésticos en: https://consumo.ediloaz.com",
      ].join("\n"),
    );
  });

  it("without a simulated reduction there is no second line", () => {
    expect(text(air())).toBe(
      [
        "Mi aire acondicionado de 1000 W consume aproximadamente ₡24 000 al mes.",
        "Calculá el consumo de tus electrodomésticos en: https://consumo.ediloaz.com",
      ].join("\n"),
    );
  });

  it.each([
    ["no cut at all", { hours: 8, minutes: 0 }],
    ["a longer time than today", { hours: 10, minutes: 0 }],
  ])("%s leaves the second line out", (_, time) => {
    expect(
      text(air({ savingsTarget: { mode: "time", ...time } })),
    ).not.toContain("Si reduzco");
  });

  it.each([
    [{ hours: 7, minutes: 0 }, "una hora diaria"],
    [{ hours: 6, minutes: 30 }, "una hora y 30 minutos diarios"],
    [{ hours: 7, minutes: 59 }, "un minuto diario"],
    [{ hours: 7, minutes: 50 }, "diez minutos diarios"],
    [{ hours: 0, minutes: 0 }, "ocho horas diarias"],
  ])("cut to %o reads “%s”", (time, words) => {
    expect(text(air({ savingsTarget: { mode: "time", ...time } }))).toContain(
      `Si reduzco su uso ${words},`,
    );
  });

  it("long cuts use digits", () => {
    expect(
      text(
        air({
          usage: { ...AIR_USAGE, hours: 24 },
          savingsTarget: { mode: "time", hours: 12, minutes: 0 },
        }),
      ),
    ).toContain(
      "Si reduzco su uso 12 horas diarias, podría ahorrar ₡432 000 al año.",
    );
  });

  it("a short use counts minutes", () => {
    expect(
      text({
        applianceSlug: "ducha-electrica",
        usage: { ...AIR_USAGE, watts: 5500, hours: 0, minutes: 10 },
        tariff: { kind: "flat", pricePerKwh: 100 },
        savingsTarget: { mode: "time", hours: 0, minutes: 7 },
      }),
    ).toBe(
      [
        "Mi ducha eléctrica de 5500 W consume aproximadamente ₡2 750 al mes.",
        "Si reduzco su uso tres minutos diarios, podría ahorrar ₡9 900 al año.",
        "Calculá el consumo de tus electrodomésticos en: https://consumo.ediloaz.com",
      ].join("\n"),
    );
  });

  it("a label figure has no power and cuts by percent", () => {
    expect(
      text({
        applianceSlug: "refrigeradora",
        usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
        tariff: { kind: "flat", pricePerKwh: 100 },
        savingsTarget: { mode: "percent", percent: 25 },
      }),
    ).toBe(
      [
        "Mi refrigeradora consume aproximadamente ₡3 000 al mes.",
        "Si reduzco su consumo un 25%, podría ahorrar ₡9 000 al año.",
        "Calculá el consumo de tus electrodomésticos en: https://consumo.ediloaz.com",
      ].join("\n"),
    );
  });

  it("several units go in plural", () => {
    expect(text(air({ usage: { ...AIR_USAGE, quantity: 2 } }))).toContain(
      "Mis 2 unidades de aire acondicionado de 1000 W consumen aproximadamente ₡48 000 al mes.",
    );
    expect(
      text({
        applianceSlug: "refrigeradora",
        usage: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 2 },
        tariff: { kind: "flat", pricePerKwh: 100 },
      }),
    ).toContain(
      "Mis 2 unidades de refrigeradora consumen aproximadamente ₡6 000 al mes.",
    );
  });

  it("keeps the case of acronyms and groups large powers", () => {
    expect(
      text({
        applianceSlug: "bombillo-led",
        usage: { ...AIR_USAGE, watts: 10 },
        tariff: { kind: "flat", pricePerKwh: 100 },
      }),
    ).toContain("Mi bombillo LED de 10 W");
    expect(text(air({ usage: { ...AIR_USAGE, watts: 12000 } }))).toContain(
      "de 12 000 W",
    );
  });

  it("a saving under ₡1 a year is not worth a line", () => {
    expect(
      text(
        air({
          tariff: { kind: "flat", pricePerKwh: 0.001 },
          savingsTarget: { mode: "time", hours: 7, minutes: 0 },
        }),
      ),
    ).not.toContain("Si reduzco");
  });

  it("an unknown appliance still reads well", () => {
    expect(text(air({ applianceSlug: "otro" }))).toContain(
      "Mi electrodoméstico de 1000 W",
    );
  });

  it("with a distributor, bills on the same base the calculator shows", () => {
    const config = air({
      tariff: { kind: "distributor", distributorId: "ice" },
      savingsTarget: { mode: "time", hours: 6, minutes: 0 },
    });
    const tariff = resolveTariff(config.tariff);
    const monthly = calculateApplianceCost(AIR_USAGE, tariff, 250).monthlyCost;
    const yearly = simulateSavings(
      AIR_USAGE,
      { mode: "time", hours: 6, minutes: 0 },
      tariff,
      250,
    ).yearlySaving;
    const message = plain(buildShareText(config, SITE, 250));
    expect(message).toContain(
      `aproximadamente ${plain(formatCrc(monthly))} al mes.`,
    );
    expect(message).toContain(
      `podría ahorrar ${plain(formatCrc(yearly))} al año.`,
    );
  });
});
