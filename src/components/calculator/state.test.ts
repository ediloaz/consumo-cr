import { describe, expect, test } from "vitest";
import { formatDuration, speakDuration } from "./display";
import {
  configForAppliance,
  deriveView,
  fieldNumber,
  initialState,
  setField,
  setMode,
  setNewMinutes,
  toFieldText,
} from "./state";

describe("field text", () => {
  test("numbers become es-CR text with up to two decimals", () => {
    expect(toFieldText(7.5)).toBe("7,5");
    expect(toFieldText(1 / 3)).toBe("0,33");
    expect(toFieldText(1000)).toBe("1000");
  });

  test("slider values read commas and reject the rest", () => {
    expect(fieldNumber("7,5")).toBe(7.5);
    expect(fieldNumber(" ")).toBeNull();
    expect(fieldNumber("abc")).toBeNull();
  });
});

describe("calculator state", () => {
  test("an unknown slug falls back to the home appliance", () => {
    expect(configForAppliance("nope").applianceSlug).toBe("aire-acondicionado");
  });

  test("the fridge gets a power equivalent of its label figure", () => {
    const state = initialState(configForAppliance("refrigeradora"));
    expect(state.mode).toBe("monthlyKwh");
    expect(state.fields).toMatchObject({
      watts: "125",
      hours: "8",
      daysPerMonth: "30",
    });

    const power = deriveView(setMode(state, "power"));
    expect(power.result?.monthlyKwh).toBeCloseTo(30);
  });

  test("going back to power keeps the power fields as they were", () => {
    const state = initialState(configForAppliance("aire-acondicionado"));
    const edited = setField(setMode(state, "monthlyKwh"), "monthlyKwh", "100");
    expect(setMode(edited, "power").fields.watts).toBe("1000");
    expect(setMode(edited, "monthlyKwh")).toBe(edited);
  });

  test("an invalid power draft does not overwrite the label figure", () => {
    const state = setField(
      initialState(configForAppliance("aire-acondicionado")),
      "watts",
      "x",
    );
    expect(setMode(state, "monthlyKwh").fields.monthlyKwh).toBe("240");
  });

  test("short use steps the simulator in minutes and keeps a cut within the use", () => {
    const shower = initialState(configForAppliance("ducha-electrica"));
    const view = deriveView(shower);
    expect(view.savings?.control).toEqual({
      mode: "time",
      currentMinutes: 10,
      newMinutes: 7,
      step: 1,
    });

    const lessUse = deriveView(setField(shower, "minutes", "5"));
    expect(lessUse.savings?.control).toMatchObject({ newMinutes: 2 });
    const noUse = deriveView(setField(shower, "minutes", "0"));
    expect(noUse.savings?.result.percent).toBe(0);
  });

  test("an odd daily time keeps the current use reachable", () => {
    const state = setField(
      initialState(configForAppliance("aire-acondicionado")),
      "hours",
      "7,3",
    );
    const control = deriveView(setNewMinutes(state, 438, 438)).savings?.control;
    expect(control).toMatchObject({ step: 1, newMinutes: 438 });
  });

  test("a wrong rate blocks the result", () => {
    const state = {
      ...initialState(configForAppliance("laptop")),
      distributorId: null,
      price: "-1",
    };
    const view = deriveView(state);
    expect(view.priceError).toBe("negative");
    expect(view.result).toBeNull();
    expect(view.config).toBeNull();
  });
});

describe("durations", () => {
  test.each([
    [360, "6\u00a0h", "6 horas"],
    [390, "6\u00a0h 30\u00a0min", "6 horas 30 minutos"],
    [61, "1\u00a0h 1\u00a0min", "1 hora 1 minuto"],
    [15, "15\u00a0min", "15 minutos"],
    [0, "0\u00a0min", "0 minutos"],
  ])("%i minutes", (minutes, compact, spoken) => {
    expect(formatDuration(minutes)).toBe(compact);
    expect(speakDuration(minutes)).toBe(spoken);
  });
});
