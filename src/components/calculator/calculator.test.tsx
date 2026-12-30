import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { getDistributor } from "@/data/tariffs";
import { formatCrc } from "@/domain/format";
import { calculateBill } from "@/domain/tariff";
import type { FlatTariff } from "@/domain/types";
import { Calculator } from "./calculator";
import { configForAppliance } from "./state";

/** The acceptance cases run on a flat ₡100 rate ("Otra"). */
const FLAT_100: FlatTariff = { kind: "flat", pricePerKwh: 100 };

// es-CR groups thousands with a non-breaking space: compare with plain spaces.
function text(element: HTMLElement): string {
  return (element.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
}

function renderHome(
  onConfigChange?: Parameters<typeof Calculator>[0]["onConfigChange"],
) {
  render(
    <Calculator
      initialConfig={{
        ...configForAppliance("aire-acondicionado"),
        tariff: FLAT_100,
      }}
      onConfigChange={onConfigChange}
    />,
  );
}

function results() {
  return screen.getByRole("region", { name: "Costo mensual estimado" });
}

function monthlyCost(): string {
  return text(within(results()).getByRole("status"));
}

function savings() {
  return screen.getByRole("region", { name: "¿Cuánto podrías ahorrar?" });
}

function field(name: RegExp) {
  return screen.getByRole("textbox", { name });
}

function type(name: RegExp, value: string) {
  fireEvent.change(field(name), { target: { value } });
}

describe("Calculator", () => {
  test("starts on the air conditioner at 1000 W, 8 h and 30 days", () => {
    renderHome();

    expect(monthlyCost()).toBe("₡24 000 al mes");
    const stats = text(results());
    expect(stats).toContain("Al año₡288 000");
    expect(stats).toContain("Energía al mes240 kWh");
    expect(stats).toContain("Por día de uso₡800");
    expect(stats).toContain("Por hora de uso₡100");
    expect(
      screen.getByRole("radio", { name: "Aire acondicionado" }),
    ).toHaveProperty("checked", true);
  });

  test("5000 W for 15 minutes a day, 30 days, costs ₡3750 a month", () => {
    renderHome();
    type(/Potencia/, "5000");
    type(/Horas al día/, "0");
    type(/Minutos adicionales/, "15");

    expect(monthlyCost()).toBe("₡3 750 al mes");
    expect(text(results())).toContain("37,5 kWh");
  });

  test("suggests going from 8 h to 6 h: ₡6000 a month, ₡72 000 a year, 60 kWh, 25 %", () => {
    renderHome();

    const slider = within(savings()).getByRole("slider", {
      name: "Nuevo uso diario",
    });
    expect(slider).toHaveProperty("value", "360");
    expect(slider.getAttribute("aria-valuetext")).toBe("6 horas");
    const panel = text(savings());
    expect(panel).toContain("₡6 000 al mes");
    expect(panel).toContain("₡72 000 al año");
    expect(panel).toContain("60 kWh menos al mes");
    expect(panel).toContain("25% del consumo");
    expect(panel).toContain("Con el cambio₡18 000/mes");
  });

  test("the savings slider follows the new daily time", () => {
    renderHome();
    const slider = within(savings()).getByRole("slider", {
      name: "Nuevo uso diario",
    });
    fireEvent.change(slider, { target: { value: "240" } });

    expect(text(savings())).toContain("₡12 000 al mes");
    expect(monthlyCost()).toBe("₡24 000 al mes");
  });

  test("updates without a button and accepts a comma decimal", () => {
    renderHome();
    type(/Horas al día/, "7,5");

    expect(monthlyCost()).toBe("₡22 500 al mes");
    expect(text(results())).toContain("225 kWh");
  });

  test("an invalid entry shows its error and never NaN", () => {
    const { container } = render(
      <Calculator
        initialConfig={{
          ...configForAppliance("aire-acondicionado"),
          tariff: FLAT_100,
        }}
      />,
    );
    type(/Potencia/, "-5");
    type(/Minutos adicionales/, "abc");

    expect(field(/Potencia/).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("No puede ser negativo.")).toBeDefined();
    expect(
      screen.getByText("Escribí solo un número, por ejemplo 1500 o 7,5."),
    ).toBeDefined();
    expect(text(results())).toContain("Revisá los datos marcados");
    expect(container.textContent).not.toMatch(/NaN|Infinity/);
  });

  test("hours plus minutes past a day point at the minutes", () => {
    renderHome();
    type(/Horas al día/, "24");
    type(/Minutos adicionales/, "1");

    expect(
      screen.getByText("Horas y minutos suman más de 24 horas al día."),
    ).toBeDefined();
  });

  test("label kWh mode keeps the result and hides the cost per hour", () => {
    renderHome();
    fireEvent.click(screen.getByRole("radio", { name: "kWh mensuales" }));

    expect(field(/Consumo de la etiqueta/)).toHaveProperty("value", "240");
    expect(monthlyCost()).toBe("₡24 000 al mes");
    expect(text(results())).not.toContain("Por hora");
    expect(
      within(savings()).getByRole("slider", { name: "Reducción del consumo" }),
    ).toHaveProperty("value", "25");
  });

  test("the fridge starts on its label figure, with the compressor note", () => {
    renderHome();
    fireEvent.click(screen.getByRole("button", { name: /Ver los 19 equipos/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Refrigeradora" }));

    expect(monthlyCost()).toBe("₡3 000 al mes");
    expect(text(results())).toContain("₡36 000");
    expect(
      screen.getByText(/el compresor se enciende y se apaga/),
    ).toBeDefined();
  });

  test("shows the most searched appliances first and all 19 on demand", () => {
    renderHome();
    const picker = screen.getByRole("group", {
      name: "Elegí un electrodoméstico",
    });
    const names = () =>
      within(picker)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("value"));
    expect(names()).toHaveLength(8);
    expect(names().slice(0, 3)).toEqual([
      "aire-acondicionado",
      "ducha-electrica",
      "refrigeradora",
    ]);
    const toggle = screen.getByRole("button", { name: /Ver los 19 equipos/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggle);
    expect(names()).toHaveLength(19);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });

  test("the rate changes every amount and stays when switching appliance", () => {
    renderHome();
    type(/Precio por kWh/, "50");
    expect(monthlyCost()).toBe("₡12 000 al mes");

    fireEvent.click(screen.getByRole("radio", { name: "Ventilador" }));
    expect(field(/Precio por kWh/)).toHaveProperty("value", "50");
  });

  test("Restablecer brings back the appliance defaults", () => {
    renderHome();
    type(/Potencia/, "2500");
    fireEvent.click(screen.getByRole("button", { name: "Restablecer" }));

    expect(field(/Potencia/)).toHaveProperty("value", "1000");
    expect(monthlyCost()).toBe("₡24 000 al mes");
  });

  test("reports the valid configuration, or null while a field is wrong", () => {
    const onConfigChange = vi.fn();
    renderHome(onConfigChange);

    type(/Horas al día/, "6");
    expect(onConfigChange).toHaveBeenLastCalledWith({
      applianceSlug: "aire-acondicionado",
      usage: {
        mode: "power",
        watts: 1000,
        quantity: 1,
        hours: 6,
        minutes: 0,
        daysPerMonth: 30,
      },
      tariff: FLAT_100,
      savingsTarget: { mode: "time", hours: 4, minutes: 0 },
    });

    type(/Horas al día/, "");
    expect(onConfigChange).toHaveBeenLastCalledWith(null);
  });

  test("starts from any given configuration", () => {
    render(
      <Calculator
        initialConfig={{
          applianceSlug: "ventilador",
          usage: {
            mode: "power",
            watts: 300,
            quantity: 1,
            hours: 8,
            minutes: 0,
            daysPerMonth: 30,
          },
          tariff: FLAT_100,
          savingsTarget: { mode: "time", hours: 2, minutes: 0 },
        }}
      />,
    );

    expect(monthlyCost()).toBe("₡7 200 al mes");
    expect(
      within(savings()).getByRole("slider", { name: "Nuevo uso diario" }),
    ).toHaveProperty("value", "120");
  });
});

describe("Calculator — distributor tariffs", () => {
  const ice = getDistributor("ice");
  const cnfl = getDistributor("cnfl");
  if (!ice || !cnfl) throw new Error("Missing distributors");
  // The air conditioner (240 kWh) on top of the typical 250 kWh household.
  const onTypicalHome = (tariff: typeof ice.tariff) =>
    formatCrc(calculateBill(490, tariff) - calculateBill(250, tariff)).replace(
      /[\u00a0\u202f]/g,
      " ",
    );

  test("starts on the ICE residential tariff, with its dates and source", () => {
    render(
      <Calculator initialConfig={configForAppliance("aire-acondicionado")} />,
    );

    expect(screen.getByRole("radio", { name: "ICE" })).toHaveProperty(
      "checked",
      true,
    );
    expect(monthlyCost()).toBe(`${onTypicalHome(ice.tariff)} al mes`);
    const page = text(document.body);
    expect(page).toContain("Instituto Costarricense de Electricidad");
    expect(page).toContain(
      "Tarifa residencial. No incluye la residencial horaria ni la prepago.",
    );
    expect(page).toContain(
      "Vigente del 1 de enero de 2026 al 31 de diciembre de 2026",
    );
    expect(
      screen.getByRole("link", { name: /Resolución RE-0072-IE-2025/ }),
    ).toBeDefined();
    expect(page).toContain("Sobre un hogar típico de 250 kWh al mes");
    expect(page).toContain(
      "el kWh adicional te cuesta ₡99,70, en el bloque de 371 kWh y más.",
    );
    // The help and the official links stay, whatever is chosen.
    expect(
      screen.getByRole("link", { name: /Tarifas de ARESEP/ }),
    ).toBeDefined();
    expect(page).not.toContain("Tarifa de ejemplo");
    expect(page).not.toContain("No es una tarifa oficial vigente");
  });

  test("CNFL, ICE and JASEC first; the other five on demand", () => {
    render(
      <Calculator initialConfig={configForAppliance("aire-acondicionado")} />,
    );
    const group = screen.getByRole("group", {
      name: "Tu distribuidora eléctrica",
    });
    const names = () =>
      within(group)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("value"));
    expect(names()).toEqual(["cnfl", "ice", "jasec", "otra"]);

    fireEvent.click(
      within(group).getByRole("button", { name: /Más distribuidoras/ }),
    );
    expect(names()).toHaveLength(9);
    fireEvent.click(within(group).getByRole("radio", { name: "Coopesantos" }));
    fireEvent.click(
      within(group).getByRole("button", { name: /Menos distribuidoras/ }),
    );
    // The chosen one stays in sight when the list folds.
    expect(names()).toEqual(["cnfl", "ice", "jasec", "coopesantos", "otra"]);
  });

  test("Otra brings the typed rate back, and a distributor bills by blocks", () => {
    render(
      <Calculator initialConfig={configForAppliance("aire-acondicionado")} />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Otra" }));
    expect(field(/Precio por kWh/)).toHaveProperty("value", "100");
    expect(monthlyCost()).toBe("₡24 000 al mes");
    type(/Precio por kWh/, "50");
    expect(monthlyCost()).toBe("₡12 000 al mes");

    fireEvent.click(screen.getByRole("radio", { name: "CNFL" }));
    expect(
      screen.queryByRole("textbox", { name: /Precio por kWh/ }),
    ).toBeNull();
    expect(monthlyCost()).toBe(`${onTypicalHome(cnfl.tariff)} al mes`);

    fireEvent.click(screen.getByRole("radio", { name: "Otra" }));
    expect(field(/Precio por kWh/)).toHaveProperty("value", "50");
  });

  test("with Mi hogar, the appliance is billed on top of the rest of it", () => {
    render(
      <Calculator
        initialConfig={configForAppliance("aire-acondicionado")}
        base={{ kWh: 100, fromHousehold: true }}
      />,
    );
    const page = text(document.body);
    expect(page).toContain("Con el resto de Mi hogar (100 kWh al mes)");
    expect(page).toContain("lleva el consumo a 340 kWh al mes");
    expect(monthlyCost()).toBe(
      `${formatCrc(calculateBill(340, ice.tariff) - calculateBill(100, ice.tariff)).replace(/[\u00a0\u202f]/g, " ")} al mes`,
    );
  });
});
