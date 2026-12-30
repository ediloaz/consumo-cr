import {
  configForAppliance,
  type CalculatorConfig,
} from "@/components/calculator/state";
import { getDistributor } from "@/data/tariffs";
import { formatCrc } from "@/domain/format";
import {
  HOUSEHOLD_STORAGE_KEY,
  LEGACY_HOUSEHOLD_STORAGE_KEY,
  serializeHousehold,
} from "@/domain/household-storage";
import { calculateBill } from "@/domain/tariff";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { householdStore } from "@/components/household/household-store";
import { CalculatorApp } from "./calculator-app";

const router = { search: "" };

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(router.search),
}));

// es-CR groups thousands with a non-breaking space: compare with plain spaces.
function text(element: Element): string {
  return (element.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
}

/** What the page starts on: the air conditioner, on the ICE tariff. */
const PAGE_CONFIG = configForAppliance("aire-acondicionado");
/** The acceptance cases run on a flat ₡100 rate ("Otra"). */
const AIR_CONFIG: CalculatorConfig = {
  ...PAGE_CONFIG,
  tariff: { kind: "flat", pricePerKwh: 100 },
};

function renderApp(config: CalculatorConfig = AIR_CONFIG) {
  return render(<CalculatorApp initialConfig={config} />);
}

const plain = (value: string) => value.replace(/[\u00a0\u202f]/g, " ");
const ICE = getDistributor("ice")!.tariff;
const CNFL = getDistributor("cnfl")!.tariff;
/** The air conditioner (240 kWh) on top of the typical 250 kWh household. */
const ICE_DEFAULT = plain(
  formatCrc(calculateBill(490, ICE) - calculateBill(250, ICE)),
);

const field = (name: RegExp) => screen.getByRole("textbox", { name });
const type = (name: RegExp, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const pick = (name: string) =>
  fireEvent.click(screen.getByRole("radio", { name }));
const household = () => screen.getByRole("region", { name: "Mi hogar" });
const commonTariff = () =>
  within(household()).getByRole("combobox", { name: "Tarifa común" });
const commonPrice = () =>
  within(household()).getByRole("textbox", { name: /Precio por kWh/ });
const results = () =>
  screen.getByRole("region", { name: "Costo mensual estimado" });
const items = () =>
  within(household())
    .queryAllByRole("listitem")
    .map((item) => text(item));

function addPower(watts: string, hours: string, minutes: string) {
  type(/Potencia/, watts);
  type(/Horas al día/, hours);
  type(/Minutos adicionales/, minutes);
  click("Agregar a Mi hogar");
}

function seed(data: string) {
  window.localStorage.setItem(HOUSEHOLD_STORAGE_KEY, data);
}

const SAVED = serializeHousehold({
  tariff: { kind: "flat", pricePerKwh: 100 },
  items: [
    {
      id: "fan",
      applianceSlug: "ventilador",
      name: "Ventilador",
      usage: {
        mode: "power",
        watts: 90,
        quantity: 2,
        hours: 8,
        minutes: 0,
        daysPerMonth: 30,
      },
    },
  ],
});

let consoleError: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  router.search = "";
  window.localStorage.clear();
  consoleError = vi.spyOn(console, "error");
});

afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  // The store outlives each test; with storage back, it starts over empty.
  act(() => householdStore.clear());
});

describe("Mi hogar", () => {
  test("starts empty, with nothing to clear", () => {
    renderApp();
    expect(text(household())).toContain("Todavía no agregaste equipos");
    expect(
      screen.queryByRole("button", { name: "Borrar mis datos" }),
    ).toBeNull();
  });

  test("four appliances add up to 372 kWh, ₡37 200 a month and ₡446 400 a year", () => {
    renderApp();
    click("Agregar a Mi hogar"); // 1000 W · 8 h · 30 d
    addPower("5000", "0", "15");
    addPower("1500", "0", "30");
    addPower("300", "8", "0");

    const panel = text(household());
    expect(panel).toContain("Total al mes₡37 200");
    expect(panel).toContain("Al año₡446 400");
    expect(panel).toContain("Energía al mes372 kWh");
    expect(panel).toContain(
      "Mayor consumo: Aire acondicionado, con el 64,5% de la energía.",
    );

    const list = items();
    expect(list).toHaveLength(4);
    expect(list[0]).toContain("₡24 000/mes");
    expect(list[0]).toContain("64,5%");
    expect(list[1]).toContain("₡7 200/mes");
    expect(list[2]).toContain("₡3 750/mes");
    expect(list[3]).toContain("₡2 250/mes");
    expect(list[3]).toContain("6%");
  });

  test("the common rate changes every amount", () => {
    renderApp();
    click("Agregar a Mi hogar");
    fireEvent.change(commonPrice(), { target: { value: "50" } });
    expect(text(household())).toContain("Total al mes₡12 000");

    fireEvent.change(commonPrice(), { target: { value: "-1" } });
    expect(text(household())).toContain("No puede ser negativo.");
    expect(text(household())).toContain("Total al mes₡12 000");
  });

  test("a distributor as common tariff bills the whole household by blocks", () => {
    renderApp();
    click("Agregar a Mi hogar"); // 240 kWh
    addPower("300", "8", "0"); // 72 kWh
    fireEvent.change(commonTariff(), { target: { value: "cnfl" } });

    const panel = text(household());
    expect(panel).toContain(
      `Total al mes${plain(formatCrc(calculateBill(312, CNFL)))}`,
    );
    expect(panel).toContain(
      "Factura por bloques de la tarifa residencial de CNFL: con 312 kWh al mes, tu hogar llega al bloque de 301 kWh y más (₡92,27 el kWh).",
    );
    expect(
      within(household()).queryByRole("textbox", { name: /Precio por kWh/ }),
    ).toBeNull();

    // Back to "Otra", the last rate returns.
    fireEvent.change(commonTariff(), { target: { value: "otra" } });
    expect(commonPrice()).toHaveProperty("value", "100");
    expect(text(household())).toContain("Total al mes₡31 200");
  });

  test("an empty household takes the tariff in use; later ones keep the common tariff", () => {
    renderApp(PAGE_CONFIG);
    pick("CNFL");
    click("Agregar a Mi hogar");
    expect(commonTariff()).toHaveProperty("value", "cnfl");

    pick("Otra");
    type(/Precio por kWh/, "80");
    click("Agregar a Mi hogar");
    expect(commonTariff()).toHaveProperty("value", "cnfl");
    expect(text(document.body)).toContain("que usa su tarifa común: CNFL.");
  });

  test("a household saved by the previous version still loads", () => {
    window.localStorage.setItem(
      LEGACY_HOUSEHOLD_STORAGE_KEY,
      SAVED.replace('"version":2', '"version":1').replace(
        /"tariff":\{[^}]*\}/,
        '"pricePerKwh":120',
      ),
    );
    renderApp();
    expect(items()).toHaveLength(1);
    expect(commonTariff()).toHaveProperty("value", "otra");
    expect(commonPrice()).toHaveProperty("value", "120");
  });

  test("survives a reload", () => {
    const first = renderApp();
    click("Agregar a Mi hogar");
    first.unmount();

    renderApp();
    expect(items()).toHaveLength(1);
    expect(items()[0]).toContain("Aire acondicionado");
  });

  test("corrupt saved data starts with an empty list and no errors", () => {
    seed('{"version":1,"items":[');
    renderApp();
    expect(text(household())).toContain("Todavía no agregaste equipos");
  });

  test("data of another version is not read", () => {
    seed(SAVED.replace('"version":2', '"version":0'));
    renderApp();
    expect(items()).toHaveLength(0);
  });

  test("blocked storage starts empty, says so and still works in memory", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    });
    renderApp();
    expect(text(household())).toContain("Este navegador no deja guardar datos");

    click("Agregar a Mi hogar");
    expect(items()).toHaveLength(1);
  });

  test("full storage keeps working and says the data is not saved", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    renderApp();
    click("Agregar a Mi hogar");
    expect(items()).toHaveLength(1);
    expect(text(household())).toContain("Este navegador no deja guardar datos");
  });

  test("Editar loads the appliance in the calculator and saves it back", () => {
    seed(SAVED);
    renderApp();
    click("Editar Ventilador");

    expect(field(/Potencia/)).toHaveProperty("value", "90");
    expect(field(/Cantidad/)).toHaveProperty("value", "2");
    expect(document.activeElement?.textContent).toContain("Estás editando");
    expect(
      screen.getByRole("button", { name: "Editar Ventilador" }),
    ).toHaveProperty("disabled", true);

    type(/Horas al día/, "4");
    click("Guardar cambios en Mi hogar");
    expect(items()).toHaveLength(1);
    expect(items()[0]).toContain("4 h al día");
    expect(screen.queryByText(/Estás editando/)).toBeNull();
    expect(
      JSON.parse(window.localStorage.getItem(HOUSEHOLD_STORAGE_KEY)!).items[0]
        .usage.hours,
    ).toBe(4);
  });

  test("cancelling an edit leaves Mi hogar as it was", () => {
    seed(SAVED);
    renderApp();
    click("Editar Ventilador");
    type(/Horas al día/, "1");
    click("Cancelar edición");

    expect(items()[0]).toContain("8 h al día");
    expect(
      screen.getByRole("button", { name: "Agregar a Mi hogar" }),
    ).toBeDefined();
  });

  test("Eliminar removes one appliance; the last one takes the saved data along", () => {
    seed(SAVED);
    renderApp();
    click("Agregar a Mi hogar");
    expect(items()).toHaveLength(2);

    click("Eliminar Aire acondicionado");
    expect(items()).toHaveLength(1);
    expect(text(household())).toContain(
      "Quitaste Aire acondicionado de Mi hogar.",
    );

    click("Eliminar Ventilador");
    expect(items()).toHaveLength(0);
    expect(window.localStorage.getItem(HOUSEHOLD_STORAGE_KEY)).toBeNull();
  });

  test("Borrar mis datos asks first", () => {
    seed(SAVED);
    renderApp();
    click("Borrar mis datos");
    expect(document.activeElement?.textContent).toBe("Cancelar");
    click("Cancelar");
    expect(items()).toHaveLength(1);
    expect(document.activeElement?.textContent).toBe("Borrar mis datos");

    click("Borrar mis datos");
    click("Sí, borrar");
    expect(items()).toHaveLength(0);
    expect(window.localStorage.getItem(HOUSEHOLD_STORAGE_KEY)).toBeNull();
    expect(text(household())).toContain("Borraste tus datos de Mi hogar.");
  });

  test("with an invalid field there is nothing to add or share", () => {
    renderApp();
    type(/Potencia/, "-5");
    expect(
      screen.getByRole("button", { name: "Agregar a Mi hogar" }),
    ).toHaveProperty("disabled", true);
    expect(
      screen.getByText(
        "Corregí los datos marcados para guardarlo o compartirlo.",
      ),
    ).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copiar resumen" })).toBeNull();
  });
});

describe("sharing", () => {
  const C1_C5 = [
    "Mi aire acondicionado de 1000 W consume aproximadamente ₡24 000 al mes.",
    "Si reduzco su uso dos horas diarias, podría ahorrar ₡72 000 al año.",
    "Calculá el consumo de tus electrodomésticos en: https://consumo.ediloaz.com",
  ].join("\n");

  const whatsappText = () => {
    const link = screen.getByRole("link", { name: /WhatsApp/ });
    const url = new URL(link.getAttribute("href")!);
    expect(url.origin + url.pathname).toBe("https://wa.me/");
    return (url.searchParams.get("text") ?? "").replace(/[\u00a0\u202f]/g, " ");
  };

  function mockClipboard(writeText = vi.fn().mockResolvedValue(undefined)) {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    return writeText;
  }

  test("WhatsApp carries the message of the example", () => {
    renderApp();
    expect(whatsappText()).toBe(C1_C5);
  });

  test("the message never carries Mi hogar", () => {
    seed(SAVED);
    renderApp();
    click("Agregar a Mi hogar");
    expect(whatsappText()).toBe(C1_C5);
    expect(whatsappText()).not.toMatch(/hogar|Ventilador/i);
  });

  test("copies the summary and announces it", async () => {
    const writeText = mockClipboard();
    renderApp();
    await act(async () => click("Copiar resumen"));

    expect(writeText.mock.calls[0]?.[0].replace(/[\u00a0\u202f]/g, " ")).toBe(
      C1_C5,
    );
    expect(screen.getByText("Resumen copiado.")).toBeDefined();
  });

  test("copies a link with only what changed", async () => {
    const writeText = mockClipboard();
    renderApp(PAGE_CONFIG);
    type(/Potencia/, "300");
    await act(async () => click("Copiar enlace"));
    expect(writeText).toHaveBeenLastCalledWith("http://localhost:3000/?w=300");

    type(/Potencia/, "1000");
    await act(async () => click("Copiar enlace"));
    expect(writeText).toHaveBeenLastCalledWith("http://localhost:3000/");

    pick("CNFL");
    await act(async () => click("Copiar enlace"));
    expect(writeText).toHaveBeenLastCalledWith("http://localhost:3000/?e=cnfl");
  });

  test("on a distributor, the message bills on top of a typical household", () => {
    renderApp(PAGE_CONFIG);
    expect(whatsappText()).toContain(
      `Mi aire acondicionado de 1000 W consume aproximadamente ${ICE_DEFAULT} al mes.`,
    );
  });

  test("a clipboard that fails shows the content selected", async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    renderApp();
    await act(async () => click("Copiar enlace"));

    expect(screen.getByText(/No pudimos copiarlo/)).toBeDefined();
    const fallback = screen.getByRole("textbox", {
      name: "Enlace para copiar",
    });
    expect(document.activeElement).toBe(fallback);
  });

  test("the system share sheet shows only where it exists", () => {
    renderApp();
    expect(screen.queryByRole("button", { name: "Compartir" })).toBeNull();
  });
});

describe("a shared link", () => {
  test("starts the calculator on its appliance", () => {
    router.search = "a=ventilador&w=300&r=120&t=100";
    renderApp();

    expect(text(within(results()).getByRole("status"))).toBe("₡7 200 al mes");
    expect(field(/Potencia/)).toHaveProperty("value", "300");
    expect(
      screen.getByRole("slider", { name: "Nuevo uso diario" }),
    ).toHaveProperty("value", "360");
  });

  test.each([
    "w=-5",
    "h=99",
    "a=xyz",
    "w=NaN",
    "w=100&w=200",
    "w=-5&h=99&a=xyz&t=-1",
  ])("?%s opens the default calculator without errors", (query) => {
    router.search = query;
    const { container } = renderApp();
    expect(text(within(results()).getByRole("status"))).toBe(
      `${ICE_DEFAULT} al mes`,
    );
    expect(container.textContent).not.toMatch(/NaN|Infinity|Revisá los datos/);
  });

  test("picks its distributor, and an old link keeps its rate", () => {
    router.search = "e=cnfl";
    const first = renderApp(PAGE_CONFIG);
    expect(screen.getByRole("radio", { name: "CNFL" })).toHaveProperty(
      "checked",
      true,
    );
    expect(text(within(results()).getByRole("status"))).toBe(
      `${plain(formatCrc(calculateBill(490, CNFL) - calculateBill(250, CNFL)))} al mes`,
    );
    first.unmount();

    router.search = "t=120";
    renderApp(PAGE_CONFIG);
    expect(screen.getByRole("radio", { name: "Otra" })).toHaveProperty(
      "checked",
      true,
    );
    expect(text(within(results()).getByRole("status"))).toBe("₡28 800 al mes");
  });

  test("leaves Mi hogar alone", () => {
    seed(SAVED);
    router.search = "a=ventilador&w=300";
    renderApp();
    expect(items()).toHaveLength(1);
    expect(items()[0]).toContain("90 W");
  });
});

describe("the prerendered page", () => {
  const prerender = () =>
    renderToString(<CalculatorApp initialConfig={PAGE_CONFIG} />);

  test("has the default result and an empty household, whatever is saved", () => {
    seed(SAVED);
    // React separates text pieces with comments; they are not visible.
    const html = prerender()
      .replace(/[\u00a0\u202f]/g, " ")
      .replaceAll("<!-- -->", "");
    expect(html).toContain(ICE_DEFAULT);
    expect(html).toContain("Instituto Costarricense de Electricidad");
    expect(html).toContain(
      "Vigente del 1 de enero de 2026 al 31 de diciembre de 2026",
    );
    expect(html).toContain("Todavía no agregaste equipos");
    expect(html).toContain("https://wa.me/?text=");
  });

  test.each([
    ["nothing saved", null, ""],
    ["a saved household", SAVED, ""],
    ["a saved household and a shared link", SAVED, "a=ventilador&w=300&t=100"],
  ])("hydrates without mismatches with %s", async (_, saved, search) => {
    const container = document.createElement("div");
    container.innerHTML = prerender();
    document.body.append(container);
    if (saved) seed(saved);
    router.search = search;
    const errors = vi.fn();

    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(
        container,
        <CalculatorApp initialConfig={PAGE_CONFIG} />,
        { onRecoverableError: errors },
      );
    });

    expect(errors).not.toHaveBeenCalled();
    if (saved) expect(text(container)).toContain("Ventilador");
    if (search) expect(text(container)).toContain("₡7 200 al mes");
    act(() => root?.unmount());
    container.remove();
  });
});
