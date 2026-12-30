import { describe, expect, it } from "vitest";
import {
  DEFAULT_DISTRIBUTOR_ID,
  DISTRIBUTORS,
  getDistributor,
  TYPICAL_HOUSEHOLD_KWH,
  TYPICAL_HOUSEHOLD_SOURCE,
} from "./tariffs";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

describe("distributor tariffs", () => {
  it("lists the 8 distributors, CNFL, ICE and JASEC first", () => {
    expect(DISTRIBUTORS.map((distributor) => distributor.id)).toEqual([
      "cnfl",
      "ice",
      "jasec",
      "esph",
      "coopelesca",
      "coopeguanacaste",
      "coopesantos",
      "coopealfaroruiz",
    ]);
  });

  it("the default distributor exists", () => {
    expect(getDistributor(DEFAULT_DISTRIBUTOR_ID)?.name).toBe("ICE");
    expect(getDistributor("nope")).toBeUndefined();
  });

  it.each(
    DISTRIBUTORS.map((distributor) => [distributor.id, distributor] as const),
  )("%s has a coherent residential tariff", (_, distributor) => {
    const { blocks } = distributor.tariff;
    expect(distributor.name.trim()).not.toBe("");
    expect(distributor.fullName.trim()).not.toBe("");
    expect(blocks.length).toBeGreaterThanOrEqual(3);

    // Contiguous and without overlaps: each block ends after the previous
    // one, on a whole kWh, and only the last one is open.
    blocks.forEach((block, index) => {
      const last = index === blocks.length - 1;
      if (last) expect(block.upToKwh).toBeNull();
      else {
        expect(Number.isInteger(block.upToKwh)).toBe(true);
        const previous = index > 0 ? (blocks[index - 1]?.upToKwh ?? 0) : 0;
        expect(block.upToKwh).toBeGreaterThan(previous);
      }
      // Every block charges something, and every amount is a real price.
      expect(
        block.pricePerKwh !== undefined || block.fixedCharge !== undefined,
      ).toBe(true);
      for (const amount of [block.pricePerKwh, block.fixedCharge]) {
        if (amount === undefined) continue;
        expect(Number.isFinite(amount)).toBe(true);
        expect(amount).toBeGreaterThan(0);
      }
    });
    // The first block always carries a charge, so every month pays one.
    expect(blocks[0]?.fixedCharge).toBeGreaterThan(0);

    expect(distributor.validFrom).toMatch(ISO_DATE);
    expect(distributor.validTo).toMatch(ISO_DATE);
    const from = new Date(`${distributor.validFrom}T00:00:00Z`);
    const to = new Date(`${distributor.validTo}T00:00:00Z`);
    expect(from.toISOString().slice(0, 10)).toBe(distributor.validFrom);
    expect(to.toISOString().slice(0, 10)).toBe(distributor.validTo);
    expect(from.getTime()).toBeLessThan(to.getTime());

    expect(distributor.resolution).toMatch(/^RE-\d{4}-IE-\d{4}$/);
    expect(distributor.source.label.trim()).not.toBe("");
    expect(new URL(distributor.source.url).protocol).toBe("https:");
  });

  // A minimum charge is the price of its first kWh at the next block's rate:
  // a check that the figures were copied right.
  it.each(
    DISTRIBUTORS.filter(
      (distributor) => distributor.tariff.blocks[0]?.pricePerKwh === undefined,
    ).map((distributor) => [distributor.id, distributor.tariff] as const),
  )("%s: the minimum charge covers its first kWh", (_, tariff) => {
    const [minimum, next] = tariff.blocks;
    expect(minimum?.fixedCharge).toBeCloseTo(
      (minimum?.upToKwh ?? 0) * (next?.pricePerKwh ?? 0),
      2,
    );
  });

  it("the typical household has a consumption and a source", () => {
    expect(TYPICAL_HOUSEHOLD_KWH).toBeGreaterThan(0);
    expect(new URL(TYPICAL_HOUSEHOLD_SOURCE.url).protocol).toBe("https:");
  });
});
