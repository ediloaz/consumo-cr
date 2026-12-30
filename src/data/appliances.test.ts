import { describe, expect, it } from "vitest";
import { calculateUsage } from "@/domain/usage";
import { validateUsage } from "@/domain/validation";
import { APPLIANCES, DEFAULT_APPLIANCE_SLUG, getAppliance } from "./appliances";

describe("appliance catalog", () => {
  it("lists the 19 appliances with unique slugs", () => {
    expect(APPLIANCES).toHaveLength(19);
    expect(new Set(APPLIANCES.map((appliance) => appliance.slug)).size).toBe(
      19,
    );
  });

  it.each(APPLIANCES.map((appliance) => [appliance.slug, appliance] as const))(
    "%s has valid defaults and an https source",
    (_, appliance) => {
      const { defaults } = appliance;
      const draft =
        defaults.mode === "power"
          ? { ...defaults }
          : {
              mode: defaults.mode,
              monthlyKwh: defaults.monthlyKwh,
              quantity: defaults.quantity,
            };
      expect(validateUsage(draft)).toEqual({ ok: true, value: defaults });
      expect(calculateUsage(defaults, 100).monthlyKwh).toBeGreaterThan(0);
      expect(appliance.name.trim()).not.toBe("");
      expect(appliance.source.label.trim()).not.toBe("");
      expect(new URL(appliance.source.url).protocol).toBe("https:");
    },
  );

  it("never models the refrigerator as nominal power × 24 h", () => {
    const fridge = getAppliance("refrigeradora");
    expect(fridge?.defaults.mode).toBe("monthlyKwh");
    expect(fridge?.cyclingCompressor).toBe(true);
  });

  it("flags the compressor note on the air conditioner too", () => {
    expect(getAppliance("aire-acondicionado")?.cyclingCompressor).toBe(true);
  });

  it("marks the short-use appliances", () => {
    const shortUse = APPLIANCES.filter((appliance) => appliance.shortUse).map(
      (a) => a.slug,
    );
    expect(shortUse).toEqual(
      expect.arrayContaining([
        "ducha-electrica",
        "freidora-de-aire",
        "microondas",
        "cafetera",
        "plancha-de-ropa",
      ]),
    );
    for (const slug of shortUse) {
      const defaults = getAppliance(slug)?.defaults;
      expect(defaults?.mode === "power" && defaults.hours).toBe(0);
    }
  });

  it("defaults the home to the 1000 W air conditioner, 8 h over 30 days", () => {
    expect(getAppliance(DEFAULT_APPLIANCE_SLUG)?.defaults).toEqual({
      mode: "power",
      watts: 1000,
      quantity: 1,
      hours: 8,
      minutes: 0,
      daysPerMonth: 30,
    });
  });

  it("returns undefined for an unknown slug", () => {
    expect(getAppliance("tostadora")).toBeUndefined();
  });
});
