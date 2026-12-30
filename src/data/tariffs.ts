import type { BlockTariff, ReferenceSource } from "@/domain/types";

/** An electricity distributor and its residential tariff (T-RE). */
export interface Distributor {
  id: string;
  /** The name people use, e.g. "CNFL". */
  name: string;
  fullName: string;
  /**
   * The residential tariff for homes below 10 kW of demand, block by block as
   * the schedule lists it. Neither the time-of-use nor the prepaid tariff.
   */
  tariff: BlockTariff;
  resolution: string;
  /** ISO dates, both included. */
  validFrom: string;
  validTo: string;
  source: ReferenceSource;
}

/*
 * When ARESEP publishes a new schedule, this file is the only one to edit:
 * every block with its price and fixed charge, the resolution and its dates.
 * Prices are the "Tarifa" column, which already includes the fuel adjustment.
 */
const SCHEDULE_2026 = {
  resolution: "RE-0072-IE-2025",
  validFrom: "2026-01-01",
  validTo: "2026-12-31",
  source: {
    label:
      "ARESEP, resolución RE-0072-IE-2025, Alcance 161 a La Gaceta 236 del 16 de diciembre de 2025",
    url: "https://www.imprentanacional.go.cr/pub/2025/12/16/ALCA161_16_12_2025.pdf",
  },
} as const;

/** In the order the calculator lists them. */
export const DISTRIBUTORS: readonly Distributor[] = [
  {
    id: "cnfl",
    name: "CNFL",
    fullName: "Compañía Nacional de Fuerza y Luz",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 30, fixedCharge: 1744.8 },
        { upToKwh: 200, pricePerKwh: 58.16 },
        { upToKwh: 300, pricePerKwh: 89.24 },
        { upToKwh: null, pricePerKwh: 92.27 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "ice",
    name: "ICE",
    fullName: "Instituto Costarricense de Electricidad",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 140, fixedCharge: 1147.43, pricePerKwh: 56.14 },
        { upToKwh: 195, fixedCharge: 2163.73, pricePerKwh: 63.47 },
        { upToKwh: 250, fixedCharge: 3208.13, pricePerKwh: 73.79 },
        { upToKwh: 370, fixedCharge: 3943.42, pricePerKwh: 85.78 },
        { upToKwh: null, fixedCharge: 7924.29, pricePerKwh: 99.7 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "jasec",
    name: "JASEC",
    fullName:
      "Junta Administrativa del Servicio Eléctrico Municipal de Cartago",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 30, fixedCharge: 1863.3 },
        { upToKwh: 200, pricePerKwh: 62.11 },
        { upToKwh: null, pricePerKwh: 76.02 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "esph",
    name: "ESPH",
    fullName: "Empresa de Servicios Públicos de Heredia",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 200, fixedCharge: 1280.77, pricePerKwh: 59.5 },
        { upToKwh: 275, fixedCharge: 2494.12, pricePerKwh: 63.95 },
        { upToKwh: 360, fixedCharge: 3303.02, pricePerKwh: 70.83 },
        { upToKwh: 500, fixedCharge: 4372.56, pricePerKwh: 78.48 },
        { upToKwh: null, fixedCharge: 7603.66, pricePerKwh: 86.95 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "coopelesca",
    name: "Coopelesca",
    fullName: "Cooperativa de Electrificación Rural de San Carlos",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 145, fixedCharge: 1533, pricePerKwh: 48.78 },
        { upToKwh: 200, fixedCharge: 3702, pricePerKwh: 55.79 },
        { upToKwh: 270, fixedCharge: 4451, pricePerKwh: 64.71 },
        { upToKwh: 390, fixedCharge: 6522, pricePerKwh: 75.06 },
        { upToKwh: null, fixedCharge: 11519, pricePerKwh: 87.08 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "coopeguanacaste",
    name: "Coopeguanacaste",
    fullName: "Cooperativa de Electrificación Rural de Guanacaste",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 30, fixedCharge: 1831.5 },
        { upToKwh: 200, pricePerKwh: 61.05 },
        { upToKwh: null, pricePerKwh: 86.07 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "coopesantos",
    name: "Coopesantos",
    fullName: "Cooperativa de Electrificación Rural de Los Santos",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 40, fixedCharge: 3020 },
        { upToKwh: 200, pricePerKwh: 75.5 },
        { upToKwh: null, pricePerKwh: 122.2 },
      ],
    },
    ...SCHEDULE_2026,
  },
  {
    id: "coopealfaroruiz",
    name: "Coopealfaroruiz",
    fullName: "Cooperativa de Electrificación Rural de Alfaro Ruiz",
    tariff: {
      kind: "blocks",
      blocks: [
        { upToKwh: 30, fixedCharge: 1803.9 },
        { upToKwh: 200, pricePerKwh: 60.13 },
        { upToKwh: null, pricePerKwh: 78.17 },
      ],
    },
    ...SCHEDULE_2026,
  },
];

/** The distributor that serves the most of the country. */
export const DEFAULT_DISTRIBUTOR_ID = "ice";

export function getDistributor(id: string): Distributor | undefined {
  return DISTRIBUTORS.find((distributor) => distributor.id === id);
}

/**
 * Monthly consumption of a typical home. An appliance is billed on top of it
 * while Mi hogar is empty, so it lands in a real block instead of paying the
 * whole minimum charge by itself.
 */
export const TYPICAL_HOUSEHOLD_KWH = 250;

export const TYPICAL_HOUSEHOLD_SOURCE: ReferenceSource = {
  label: "ARESEP, hogar con un consumo promedio de 250 kWh mensual",
  url: "https://aresep.go.cr/noticias/aresep-fija-rebaja-en-tarifas-electricas-para-el-2026/",
};
