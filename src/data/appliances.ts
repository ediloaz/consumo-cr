import type { Appliance, PowerUsage, ReferenceSource } from "@/domain/types";

// Reference figures are typical values, presented to the user as estimates.
const CNFL_BROCHURE: ReferenceSource = {
  label: "CNFL — Descubra el más gastón",
  url: "https://www.cnfl.go.cr/contenido/documentos/eficiencia/descubre-al-mas-gaston.pdf",
};

const CNFL_CALCULATOR: ReferenceSource = {
  label: "CNFL — Calculadora energética",
  url: "https://www.cnfl.go.cr/interes/eficiencia-energetica/servicios-de-sensibilizacion-ee/calculadora-energetica",
};

const EWEB_TABLE: ReferenceSource = {
  label: "EWEB — Typical Residential Electricity Use and Cost",
  url: "https://www.eweb.org/documents/energy-efficiency/cost-of-use-common-household-appliances-and-electronics.pdf",
};

const VIRGINIA_TECH: ReferenceSource = {
  label:
    "Virginia Cooperative Extension — Estimating Appliance and Home Electronic Energy Use",
  url: "https://www.pubs.ext.vt.edu/2901/2901-9014/2901-9014.html",
};

const PENN_STATE: ReferenceSource = {
  label: "Penn State EGEE 102 — Common Appliance Power Ratings",
  url: "https://courses.ems.psu.edu/egee102/node/2387",
};

const PHILIPS_AIRFRYER: ReferenceSource = {
  label: "Philips — Essential Airfryer HD9252, ficha técnica",
  url: "https://www.philips.co.uk/c-p/HD9252_90/essential-airfryer",
};

function power(
  watts: number,
  hours: number,
  minutes: number,
  daysPerMonth: number,
): PowerUsage {
  return { mode: "power", watts, quantity: 1, hours, minutes, daysPerMonth };
}

const base = { shortUse: false, cyclingCompressor: false } as const;

export const APPLIANCES: readonly Appliance[] = [
  {
    ...base,
    slug: "aire-acondicionado",
    name: "Aire acondicionado",
    icon: "air-conditioner",
    defaults: power(1000, 8, 0, 30),
    cyclingCompressor: true,
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "refrigeradora",
    name: "Refrigeradora",
    icon: "refrigerator",
    // Label consumption, never nominal power × 24 h: the compressor cycles.
    defaults: { mode: "monthlyKwh", monthlyKwh: 30, quantity: 1 },
    cyclingCompressor: true,
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "ducha-electrica",
    name: "Ducha eléctrica",
    icon: "shower",
    defaults: power(5500, 0, 10, 30),
    shortUse: true,
    source: CNFL_BROCHURE,
  },
  {
    ...base,
    slug: "freidora-de-aire",
    name: "Freidora de aire",
    icon: "air-fryer",
    defaults: power(1400, 0, 20, 15),
    shortUse: true,
    source: PHILIPS_AIRFRYER,
  },
  {
    ...base,
    slug: "ventilador",
    name: "Ventilador",
    icon: "fan",
    defaults: power(90, 8, 0, 30),
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "televisor",
    name: "Televisor",
    icon: "tv",
    defaults: power(110, 4, 0, 30),
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "computadora-de-escritorio",
    name: "Computadora de escritorio",
    icon: "desktop",
    defaults: power(120, 6, 0, 22),
    source: VIRGINIA_TECH,
  },
  {
    ...base,
    slug: "laptop",
    name: "Laptop",
    icon: "laptop",
    defaults: power(50, 6, 0, 22),
    source: VIRGINIA_TECH,
  },
  {
    ...base,
    slug: "lavadora",
    name: "Lavadora",
    icon: "washing-machine",
    defaults: power(500, 1, 0, 12),
    source: VIRGINIA_TECH,
  },
  {
    ...base,
    slug: "secadora-de-ropa",
    name: "Secadora de ropa",
    icon: "dryer",
    defaults: power(5000, 1, 0, 8),
    source: CNFL_BROCHURE,
  },
  {
    ...base,
    slug: "microondas",
    name: "Microondas",
    icon: "microwave",
    defaults: power(1100, 0, 15, 30),
    shortUse: true,
    source: VIRGINIA_TECH,
  },
  {
    ...base,
    slug: "cocina-electrica",
    name: "Cocina eléctrica",
    icon: "stove",
    defaults: power(2000, 1, 0, 30),
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "horno-electrico",
    name: "Horno eléctrico",
    icon: "oven",
    defaults: power(1200, 0, 30, 8),
    shortUse: true,
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "cafetera",
    name: "Cafetera",
    icon: "coffee-maker",
    defaults: power(1000, 0, 10, 30),
    shortUse: true,
    source: VIRGINIA_TECH,
  },
  {
    ...base,
    slug: "plancha-de-ropa",
    name: "Plancha de ropa",
    icon: "iron",
    defaults: power(1200, 0, 20, 8),
    shortUse: true,
    source: VIRGINIA_TECH,
  },
  {
    ...base,
    slug: "bombillo-led",
    name: "Bombillo LED",
    icon: "light-bulb",
    defaults: power(10, 5, 0, 30),
    source: CNFL_BROCHURE,
  },
  {
    ...base,
    slug: "router-de-internet",
    name: "Router de internet",
    icon: "router",
    defaults: power(10, 24, 0, 30),
    source: PENN_STATE,
  },
  {
    ...base,
    slug: "consola-de-videojuegos",
    name: "Consola de videojuegos",
    icon: "game-console",
    defaults: power(150, 2, 0, 30),
    source: EWEB_TABLE,
  },
  {
    ...base,
    slug: "personalizado",
    name: "Electrodoméstico personalizado",
    icon: "plug",
    // The user types the power from the nameplate, as the CNFL calculator asks.
    defaults: power(100, 1, 0, 30),
    source: CNFL_CALCULATOR,
  },
];

/** Default selection of the home calculator. */
export const DEFAULT_APPLIANCE_SLUG = "aire-acondicionado";

export function getAppliance(slug: string): Appliance | undefined {
  return APPLIANCES.find((appliance) => appliance.slug === slug);
}
