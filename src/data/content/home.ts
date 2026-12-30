import type { PowerUsage } from "@/domain/types";
import type { ContentPoint, HomeFaq, HomeText } from "./types";

/**
 * Last real change of the copy. The sitemap takes the latest of this date and
 * the start of the tariff schedule: never the build date, which would change
 * on every deploy and teach search engines to ignore it.
 */
export const CONTENT_REVISED_ON = "2026-12-29";

/** The worked example of the home page: one 1000 W appliance, 8 h a day. */
const EXAMPLE: PowerUsage = {
  mode: "power",
  watts: 1000,
  quantity: 1,
  hours: 8,
  minutes: 0,
  daysPerMonth: 30,
};

/** Watts to kWh, the arithmetic alone: one day of a 1500 W appliance for 2 h. */
const CONVERSION: PowerUsage = {
  mode: "power",
  watts: 1500,
  quantity: 1,
  hours: 2,
  minutes: 0,
  daysPerMonth: 1,
};

export interface HomeCopy {
  /** The full title: the home page does not get the layout template. */
  title: string;
  description: string;
  scenarios: { example: PowerUsage; conversion: PowerUsage };
  steps: { heading: string; items: readonly ContentPoint[] };
  watts: {
    heading: string;
    paragraphs: readonly HomeText[];
    formula: string;
    example: HomeText;
    billing: HomeText;
  };
  price: { heading: string; paragraphs: readonly HomeText[] };
  reference: { heading: string; intro: HomeText; outro: string };
  tips: { heading: string; items: readonly ContentPoint[] };
  faqs: readonly HomeFaq[];
}

export const HOME_COPY: HomeCopy = {
  title: "Calculadora de consumo eléctrico Costa Rica | Consumo CR",
  description:
    "Calculá cuánto gastan tus electrodomésticos en electricidad, conocé su consumo mensual en kWh y descubrí cuánto dinero podés ahorrar en colones.",
  scenarios: { example: EXAMPLE, conversion: CONVERSION },
  steps: {
    heading: "Cómo funciona la calculadora",
    items: [
      {
        title: "Elegí el equipo",
        text: "Arranca con una potencia y un uso típicos, que podés cambiar por los de la placa o la etiqueta de tu equipo.",
      },
      {
        title: "Ajustá cómo lo usás",
        text: "Horas y minutos al día, días al mes y cantidad. Si conocés los kWh mensuales de la etiqueta, usalos directamente.",
      },
      {
        title: "Elegí tu distribuidora",
        text: "El costo sale de la tarifa residencial por bloques de tu empresa, y el simulador te dice cuánto ahorrás usándolo menos.",
      },
      {
        title: "Sumá tus equipos en Mi hogar",
        text: "Ves el total del mes, cuál consume más y cuánto pesa cada uno. Los datos se quedan en tu navegador.",
      },
    ],
  },
  watts: {
    heading: "Watts y kWh: cómo calcular el consumo eléctrico",
    paragraphs: [
      "Los watts (W) son la potencia: cuánta electricidad usa un equipo en cada instante mientras está encendido. Los kilowatts hora (kWh) son energía, es decir, potencia por tiempo. El recibo eléctrico cobra kWh, no watts.",
      "Para pasar de watts a kWh, se divide la potencia entre 1000 y se multiplica por las horas de uso:",
    ],
    formula: "kWh = watts ÷ 1000 × horas de uso",
    example: (c) =>
      `Por ejemplo, un equipo de ${c.scenario("example").power} encendido ${c.scenario("example").dailyTime} al día consume ${c.scenario("example").dailyKwh} por día; ${c.scenario("example").days} son ${c.scenario("example").monthlyKwh}.`,
    billing: (c) =>
      `Esos kWh no se cobran a un solo precio. Con la tarifa residencial del ${c.distributor} y sumados a un hogar típico de ${c.baseKwh} al mes, cuestan ${c.scenario("example").monthlyCost} al mes y ${c.scenario("example").yearlyCost} al año.`,
  },
  price: {
    heading: "¿Cuánto cuesta un kWh en Costa Rica?",
    paragraphs: [
      "No hay un precio único. Cada distribuidora tiene su tarifa residencial, que fija ARESEP, y se cobra por bloques: los primeros kWh del mes van a un precio, los siguientes a otro, y se suma un cargo mínimo o un cargo fijo según la empresa. Por eso el promedio por kWh cambia con lo que consume la casa.",
      (c) =>
        `Para un hogar típico de ${c.baseKwh} al mes, el promedio va de ${c.averageRange.min.value} con ${c.averageRange.min.name} a ${c.averageRange.max.value} con ${c.averageRange.max.name}. La tabla muestra la factura de energía de ese hogar en cada empresa y cuánto le suman 100 kWh más.`,
    ],
  },
  reference: {
    heading: "Cuánto consumen los electrodomésticos de la casa",
    intro: (c) =>
      `Estos son los valores típicos de la calculadora, ordenados de mayor a menor consumo. El costo es lo que cada equipo le suma, por sí solo, a un hogar típico de ${c.baseKwh} con la tarifa del ${c.distributor}.`,
    outro:
      "Los equipos que calientan o enfrían tienen potencias de miles de watts, y los electrónicos, de decenas. Por eso uno potente que se usa pocos minutos puede pesar más en el recibo que uno chico encendido todo el día.",
  },
  tips: {
    heading: "Cómo ahorrar electricidad en Costa Rica",
    items: [
      {
        title: "Empezá por el equipo que más consume",
        text: "Agregá tus equipos a Mi hogar: el primero de la lista es donde cualquier cambio rinde más.",
      },
      {
        title: "Mirá tu bloque en el recibo",
        text: "Si la casa está cerca del límite de un bloque, unos kWh menos evitan que los últimos del mes se cobren al precio más alto.",
      },
      {
        title: "Cuidá los equipos que calientan",
        text: "Ducha, secadora, cocina, horno y plancha usan miles de watts: un minuto menos de cada uno vale más que horas de un bombillo.",
      },
      {
        title: "Apagá lo que queda en espera",
        text: "Televisores, consolas y cargadores consumen un poco aunque no se usen; una regleta con interruptor los apaga juntos.",
      },
      {
        title: "Elegí por la etiqueta al comprar",
        text: "Entre dos equipos parecidos, el de menos kWh al año se va pagando solo, recibo tras recibo.",
      },
    ],
  },
  faqs: [
    {
      question: "¿Cómo se calcula el consumo eléctrico de un electrodoméstico?",
      answer:
        "Se multiplica la potencia en kilowatts por las horas de uso al día y por los días del mes; el resultado son los kWh del mes. Después, esos kWh se cobran con la tarifa por bloques de tu distribuidora, que es la cuenta que hace la calculadora.",
    },
    {
      question: "¿Cómo convierto watts a kWh?",
      answer: (c) =>
        `Dividí los watts entre 1000 para tenerlos en kilowatts y multiplicalos por las horas de uso. Un equipo de ${c.scenario("conversion").power} durante ${c.scenario("conversion").dailyTime} consume ${c.scenario("conversion").dailyKwh}.`,
    },
    {
      question: "¿Cuánto cuesta un kWh en Costa Rica?",
      answer: (c) =>
        `Depende de la distribuidora y de cuánto consume la casa, porque la tarifa residencial va por bloques. Para un hogar típico de ${c.baseKwh}, el promedio va de ${c.averageRange.min.value} (${c.averageRange.min.name}) a ${c.averageRange.max.value} (${c.averageRange.max.name}), con la tarifa de ARESEP vigente hasta el ${c.validTo}.`,
    },
    {
      question: "¿Qué electrodomésticos consumen más electricidad?",
      answer: (c) =>
        `Con sus usos típicos, los tres primeros de la tabla son: ${c.topConsumers.map((item) => `${item.name.toLowerCase()} (${item.monthlyKwh} al mes)`).join(", ")}. En general pesan más los que calientan o enfrían, pero el uso manda: una ducha de pocos minutos puede superar a un televisor encendido toda la tarde.`,
    },
    {
      question: "¿Qué distribuidora elijo?",
      answer: (c) =>
        `La que aparece en tu recibo eléctrico. La calculadora trae la tarifa residencial de ${c.distributorList}. Si tenés otra tarifa, elegí «Otra» y escribí tu precio por kWh.`,
    },
    {
      question: "¿La calculadora incluye impuestos y otros cargos del recibo?",
      answer:
        "No. Calcula la energía con la tarifa residencial; el IVA, el alumbrado público, el tributo a bomberos y otros cargos del recibo quedan afuera. Por eso el recibo real suele ser algo mayor.",
    },
    {
      question: "¿Mis datos salen de mi teléfono o computadora?",
      answer:
        "No. Todo se calcula en tu navegador, y Mi hogar se guarda solo en ese navegador. Podés borrarlo cuando quieras con «Borrar mis datos».",
    },
  ],
};
