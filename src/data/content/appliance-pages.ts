import type { MonthlyKwhUsage, PowerUsage } from "@/domain/types";
import type { AppliancePage } from "./types";

function power(
  watts: number,
  hours: number,
  minutes: number,
  daysPerMonth: number,
  quantity = 1,
): PowerUsage {
  return { mode: "power", watts, quantity, hours, minutes, daysPerMonth };
}

function label(monthlyKwh: number, quantity = 1): MonthlyKwhUsage {
  return { mode: "monthlyKwh", monthlyKwh, quantity };
}

/*
 * One page per search intent: "cuánto consume / gasta un X". Every figure in
 * the copy comes from the scenarios through the engine; the text only writes
 * what the engine cannot know (how the appliance works, what to do about it).
 */
export const APPLIANCE_PAGES: readonly AppliancePage[] = [
  {
    slug: "aire-acondicionado",
    applianceSlug: "aire-acondicionado",
    name: "Aire acondicionado",
    title: "Cuánto gasta un aire acondicionado al mes",
    description:
      "Calculá cuánto gasta tu aire acondicionado en colones según sus watts, las horas que lo usás y tu distribuidora, con la tarifa residencial vigente en Costa Rica.",
    heading: "¿Cuánto gasta un aire acondicionado al mes?",
    lead: (c) =>
      `Un aire acondicionado de ${c.scenario("night").power} que trabaja ${c.scenario("night").dailyTime} cada noche consume ${c.scenario("night").monthlyKwh} al mes. En un hogar típico del ${c.distributor}, eso le suma unos ${c.scenario("night").monthlyCost} al recibo. Poné los watts de la placa de tu equipo y las horas reales para ver tu caso.`,
    examples: {
      heading: "Cuánto gasta un aire acondicionado según cómo lo usás",
      intro:
        "La marca pesa menos de lo que parece: lo que mueve la cuenta son las horas encendido y la potencia real del equipo. Estos son usos comunes en una casa:",
      scenarios: [
        {
          id: "night",
          label: "Para dormir, todas las noches",
          usage: power(1000, 8, 0, 30),
        },
        {
          id: "evening",
          label: "Unas horas en la tarde",
          usage: power(1000, 4, 0, 30),
        },
        {
          id: "remote",
          label: "Teletrabajo, de lunes a viernes",
          usage: power(1000, 9, 0, 22),
        },
        {
          id: "large",
          label: "Equipo grande, de unos 18 000 BTU, por la noche",
          usage: power(1700, 8, 0, 30),
        },
        {
          id: "two",
          label: "Dos equipos, uno por cuarto",
          usage: power(1000, 8, 0, 30, 2),
        },
      ],
    },
    usage: {
      heading: "Cómo consume un aire acondicionado",
      paragraphs: [
        "El aire acondicionado no gasta su potencia completa todo el tiempo. El compresor arranca, enfría hasta la temperatura que programaste y se detiene, mientras el ventilador de adentro sigue moviendo aire. Los watts de la placa son un techo: el consumo real depende de cuántas veces vuelve a arrancar el compresor.",
        "Los BTU miden cuánto calor saca del cuarto, no cuánta electricidad usa. Para saber el consumo hay que mirar los watts, o los amperios y el voltaje, en la placa de la unidad de afuera o en el manual. Un equipo inverter regula la velocidad del compresor en lugar de apagarlo y encenderlo, y con el cuarto ya frío suele trabajar muy por debajo de su potencia máxima.",
        "Como suele ser el equipo que más energía usa en la casa, es también el que más fácil empuja el consumo del mes hacia los bloques caros de la tarifa, donde cada kWh extra se cobra a mayor precio que los primeros.",
      ],
    },
    factors: {
      heading: "Qué hace que un aire acondicionado gaste más",
      items: [
        {
          title: "La temperatura programada",
          text: "Cada grado más frío obliga al compresor a trabajar más rato. Bajarlo a 18 °C no enfría más rápido: solo lo mantiene encendido por más tiempo.",
        },
        {
          title: "El tamaño del cuarto",
          text: "Un equipo chico para un cuarto grande nunca llega a la temperatura y trabaja sin parar; uno sobredimensionado arranca y se detiene muchas veces.",
        },
        {
          title: "El sol y las rendijas",
          text: "Una pared al sol de la tarde, un techo sin cielo raso o una puerta que no cierra bien meten calor que el equipo tiene que volver a sacar.",
        },
        {
          title: "Filtros sucios",
          text: "Pasa menos aire por el serpentín y el equipo tarda más en enfriar el mismo cuarto.",
        },
        {
          title: "Inverter o convencional",
          text: "El inverter baja la velocidad del compresor en lugar de apagarlo, y en uso prolongado suele gastar menos que uno convencional de la misma capacidad.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con el aire acondicionado",
      items: [
        {
          title: "Programalo entre 24 y 26 °C",
          text: "Es un rango cómodo para dormir y deja que el compresor descanse más seguido. Con un ventilador al lado se siente más fresco sin bajar la temperatura.",
        },
        {
          title: "Usá el temporizador o el modo sueño",
          text: "Que se apague solo en la madrugada, cuando afuera ya bajó el calor.",
        },
        {
          title: "Cerrá cortinas de día",
          text: "En las ventanas que dan al sol, evitan que el cuarto se caliente antes de que llegués a encenderlo.",
        },
        {
          title: "Limpiá los filtros cada mes",
          text: "Se sacan sin herramientas y se lavan con agua. El mantenimiento completo, con un técnico, una vez al año.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Cuánto consume un aire acondicionado de 12 000 BTU?",
        answer: (c) =>
          `Depende de su eficiencia, pero un equipo convencional de 12 000 BTU suele rondar los 1000 a 1200 W. Con ${c.scenario("night").power} durante ${c.scenario("night").dailyTime} cada noche son ${c.scenario("night").monthlyKwh} al mes, que en un hogar típico del ${c.distributor} suman unos ${c.scenario("night").monthlyCost}. Un inverter de la misma capacidad puede gastar bastante menos.`,
      },
      {
        question: "¿Cuánto más gasta tener dos aires acondicionados?",
        answer: (c) =>
          `Cerca del doble, pero no exacto: cada kWh se cobra en el bloque donde cae, y el segundo equipo lleva el consumo de la casa más arriba en la tarifa. En los ejemplos, uno cada noche suma ${c.scenario("night").monthlyCost} al mes y dos suman ${c.scenario("two").monthlyCost}.`,
      },
      {
        question: "¿Conviene apagarlo cuando salgo un rato?",
        answer:
          "Para salidas largas, sí: enfriar un cuarto vacío es pagar por nada. Para un rato corto, subir la temperatura un par de grados evita que el equipo arranque a toda potencia para recuperar el frío al volver.",
      },
      {
        question: "¿Por qué el costo cambia si elijo otra distribuidora?",
        answer:
          "Cada empresa tiene su propia tarifa residencial por bloques, aprobada por ARESEP. El mismo uso nocturno cuesta distinto con el ICE, la CNFL o una cooperativa, y la tabla de esta página lo muestra empresa por empresa.",
      },
    ],
  },
  {
    slug: "ducha-electrica",
    applianceSlug: "ducha-electrica",
    name: "Ducha eléctrica",
    title: "Cuánto gasta una ducha eléctrica en Costa Rica",
    description:
      "Calculá cuánto gasta la ducha eléctrica de tu casa en colones por baño, por mes y por año, según su potencia, los minutos y cuántas personas se bañan.",
    heading: "¿Cuánto gasta una ducha eléctrica?",
    lead: (c) =>
      `Una ducha eléctrica de ${c.scenario("one").power} encendida ${c.scenario("one").dailyTime} al día consume ${c.scenario("one").monthlyKwh} al mes. Parece poco tiempo, pero mientras corre el agua caliente es de los equipos más potentes de la casa: con la tarifa del ${c.distributor} son unos ${c.scenario("one").monthlyCost} al mes por persona.`,
    examples: {
      heading: "Cuánto gasta la ducha según los baños de la casa",
      intro:
        "La ducha solo consume mientras corre el agua. Lo que más cambia el resultado es cuántas personas se bañan y cuánto dura cada baño:",
      scenarios: [
        {
          id: "one",
          label: "Una persona, un baño al día",
          usage: power(5500, 0, 10, 30),
        },
        {
          id: "single",
          label: "Un solo baño",
          usage: power(5500, 0, 10, 1),
        },
        {
          id: "family",
          label: "Familia de cuatro, un baño cada uno",
          usage: power(5500, 0, 40, 30),
        },
        {
          id: "short",
          label: "Baños cortos de una persona",
          usage: power(5500, 0, 5, 30),
        },
        {
          id: "warm",
          label: "En posición tibia o una ducha de menor potencia",
          usage: power(3500, 0, 10, 30),
        },
      ],
    },
    usage: {
      heading: "Cómo consume una ducha eléctrica",
      paragraphs: [
        "La ducha calienta el agua al paso: una resistencia dentro de la regadera se enciende cuando el agua empieza a correr y se apaga cuando cerrás la llave. No guarda agua caliente, así que no gasta nada mientras nadie se baña, pero con el agua corriendo trabaja a toda su potencia.",
        "Las duchas que se venden en el país suelen ir de unos 3500 a 5500 W, varias veces la potencia de un aire acondicionado de cuarto. El selector de temperatura cambia qué parte de la resistencia trabaja: la posición más caliente usa la potencia completa y la tibia, menos.",
        "Por eso los minutos pesan tanto en el recibo: cada minuto extra bajo el agua cuenta como si un equipo de varios miles de watts se quedara encendido ese minuto.",
      ],
    },
    factors: {
      heading: "Qué hace que la ducha gaste más",
      items: [
        {
          title: "Los minutos con el agua corriendo",
          text: "Es lo único que enciende la resistencia. Diez minutos diarios por persona se notan en el recibo de una familia.",
        },
        {
          title: "La posición del selector",
          text: "La caliente usa la resistencia completa; en los días de calor, la tibia alcanza.",
        },
        {
          title: "Cuántas personas se bañan",
          text: "Cada baño suma su propio rato de resistencia encendida, así que una casa de cuatro paga cuatro veces el tiempo de una persona.",
        },
        {
          title: "El agua más fría",
          text: "En zonas altas o de madrugada el agua llega más fría, y se tiende a usar la posición caliente por más tiempo.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con la ducha eléctrica",
      items: [
        {
          title: "Cerrá la llave mientras te enjabonás",
          text: "Sin agua corriendo la resistencia se apaga, y esos minutos no se cobran.",
        },
        {
          title: "Usá la posición tibia cuando haga calor",
          text: "La diferencia de potencia entre posiciones se paga en cada baño, todos los días.",
        },
        {
          title: "Medí el tiempo del baño",
          text: "Una canción o la alarma del celular sirven de referencia para no quedarse de más.",
        },
        {
          title: "Revisá la instalación",
          text: "Cables que se calientan o chispazos son un riesgo. La ducha la instala un electricista, con el calibre de cable y la protección que pide el fabricante.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Cuánto gasta una ducha eléctrica por baño?",
        answer: (c) =>
          `Un baño de ${c.scenario("single").dailyTime} con una ducha de ${c.scenario("single").power} consume ${c.scenario("single").monthlyKwh} y cuesta cerca de ${c.scenario("single").monthlyCost} con la tarifa del ${c.distributor}.`,
      },
      {
        question: "¿Cuánto se ahorra con baños más cortos?",
        answer: (c) =>
          `Si una persona baja de ${c.scenario("one").dailyTime} a ${c.scenario("short").dailyTime} por baño, la casa ahorra unos ${c.difference("one", "short").monthlyCost} al mes, ${c.difference("one", "short").yearlyCost} al año.`,
      },
      {
        question: "¿Por qué la ducha pesa tanto en el recibo si se usa poco?",
        answer:
          "Porque su potencia es muy alta: en pocos minutos usa la energía que un televisor gasta en horas. El recibo cobra kWh, es decir, potencia por tiempo, y la ducha compensa el poco tiempo con muchos watts.",
      },
      {
        question: "¿Gasta menos la ducha en la posición tibia?",
        answer: (c) =>
          `Sí. Con baños de la misma duración, la ducha en tibio del ejemplo (${c.scenario("warm").power}) consume ${c.scenario("warm").monthlyKwh} al mes, contra ${c.scenario("one").monthlyKwh} en la posición más caliente.`,
      },
    ],
  },
  {
    slug: "refrigeradora",
    applianceSlug: "refrigeradora",
    name: "Refrigeradora",
    title: "Cuánto consume una refrigeradora al mes",
    description:
      "Calculá cuánto consume y cuánto te cuesta la refrigeradora en colones con los kWh de su etiqueta, y cuánto ahorrarías al cambiar un modelo viejo.",
    heading: "¿Cuánto consume una refrigeradora?",
    lead: (c) =>
      `Una refrigeradora eficiente consume alrededor de ${c.scenario("efficient").monthlyKwh} al mes, unos ${c.scenario("efficient").dailyKwh} al día, y en un hogar típico del ${c.distributor} cuesta cerca de ${c.scenario("efficient").monthlyCost} al mes. Una más vieja o más grande puede gastar bastante más, todos los meses del año.`,
    examples: {
      heading: "Cuánto consume una refrigeradora según su tipo",
      intro:
        "La refrigeradora se calcula con los kWh de la etiqueta energética y no con los watts: es el único dato que ya toma en cuenta que el compresor se apaga y se enciende solo.",
      scenarios: [
        {
          id: "efficient",
          label: "De una puerta, eficiente",
          usage: label(30),
        },
        {
          id: "large",
          label: "De dos puertas con congelador grande",
          usage: label(45),
        },
        {
          id: "old",
          label: "Un modelo de más de 15 años",
          usage: label(70),
        },
        {
          id: "two",
          label: "Una segunda refrigeradora de reserva",
          usage: label(30, 2),
        },
      ],
    },
    usage: {
      heading: "Cómo consume una refrigeradora",
      paragraphs: [
        "Es el único equipo de la casa que pasa enchufado las 24 horas, pero no consume todo el tiempo: el termostato enciende el compresor cuando sube la temperatura adentro y lo apaga al llegar al frío programado. Multiplicar los watts de la placa por 24 horas daría un consumo varias veces mayor que el real.",
        "Por eso la calculadora arranca con los kWh mensuales. La etiqueta o el manual suelen dar el consumo anual en kWh, y dividido entre 12 da el dato del mes. Si tu modelo no tiene etiqueta, la de uno parecido en tamaño y antigüedad sirve de referencia.",
        "Aunque no sea el equipo más caro de la casa, su consumo es constante, así que cualquier ahorro se repite en todos los recibos del año.",
      ],
    },
    factors: {
      heading: "Qué hace que una refrigeradora gaste más",
      items: [
        {
          title: "La antigüedad",
          text: "Los compresores y el aislamiento de hace más de una década son menos eficientes, y los empaques se resecan con los años.",
        },
        {
          title: "El empaque de la puerta",
          text: "Si no sella, entra aire tibio todo el día y el compresor casi no descansa.",
        },
        {
          title: "Dónde está",
          text: "Junto a la cocina, al sol o pegada a la pared, le cuesta más sacar el calor por la parte de atrás.",
        },
        {
          title: "Abrirla seguido",
          text: "Cada vez que se abre entra aire caliente y húmedo que hay que volver a enfriar.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con la refrigeradora",
      items: [
        {
          title: "Dejale espacio atrás",
          text: "Unos centímetros entre la parte trasera y la pared ayudan a que salga el calor del condensador.",
        },
        {
          title: "Probá el empaque con una hoja",
          text: "Cerrá la puerta sobre una hoja de papel: si sale sin resistencia, el empaque necesita cambio.",
        },
        {
          title: "No guardés comida caliente",
          text: "Dejala enfriar antes, para no obligar al compresor a sacar ese calor.",
        },
        {
          title: "Termostato en el punto medio",
          text: "El frío máximo rara vez hace falta, y se paga todos los días del mes.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Cuánto consume una refrigeradora al día?",
        answer: (c) =>
          `Una eficiente de ${c.scenario("efficient").monthlyKwh} al mes usa unos ${c.scenario("efficient").dailyKwh} al día. Es poco por día, pero son los 365 días del año.`,
      },
      {
        question: "¿Por qué no se calcula con los watts por 24 horas?",
        answer:
          "Porque el compresor no trabaja todo el día: se enciende y se apaga según la temperatura de adentro. Los watts de la placa son lo que usa mientras está encendido, y multiplicarlos por 24 horas exagera mucho el consumo.",
      },
      {
        question: "¿Vale la pena cambiar una refrigeradora vieja?",
        answer: (c) =>
          `Puede valer. En los ejemplos, pasar de un modelo viejo a uno eficiente ahorra unos ${c.difference("old", "efficient").monthlyCost} al mes, ${c.difference("old", "efficient").yearlyCost} al año. Para decidir, compará ese ahorro con el precio de la nueva y con los años que le quedan a la vieja.`,
      },
      {
        question: "¿Dónde veo el consumo de mi refrigeradora?",
        answer:
          "En la etiqueta energética de los modelos nuevos o en el manual, como kWh por año o por mes. Si solo encontrás los watts, la calculadora también los acepta, pero el resultado va a ser una estimación más gruesa.",
      },
    ],
  },
  {
    slug: "freidora-de-aire",
    applianceSlug: "freidora-de-aire",
    name: "Freidora de aire",
    title: "Cuánto gasta una freidora de aire en Costa Rica",
    description:
      "Calculá cuánto gasta tu freidora de aire en colones por uso y por mes según sus watts y los minutos que cocinás, y comparala con el horno eléctrico.",
    heading: "¿Cuánto gasta una freidora de aire?",
    lead: (c) =>
      `Una freidora de aire de ${c.scenario("usual").power} usada ${c.scenario("usual").dailyTime} por vez, ${c.scenario("usual").days}, consume ${c.scenario("usual").monthlyKwh} al mes: unos ${c.scenario("usual").monthlyCost} con la tarifa del ${c.distributor}. Tiene mucha potencia, pero trabaja pocos minutos.`,
    examples: {
      heading: "Cuánto gasta la freidora de aire según cuánto cocinás",
      intro:
        "La freidora trabaja pocos minutos por vez, así que la cuenta depende de cuántos días la usás y de cuánto dura cada tanda:",
      scenarios: [
        {
          id: "usual",
          label: "Algunos días de la semana",
          usage: power(1400, 0, 20, 15),
        },
        {
          id: "daily",
          label: "Todos los días, media hora",
          usage: power(1400, 0, 30, 30),
        },
        {
          id: "single",
          label: "Una sola vez",
          usage: power(1400, 0, 20, 1),
        },
        {
          id: "oven",
          label: "Los mismos platos en un horno eléctrico, con precalentado",
          usage: power(2000, 0, 35, 15),
        },
      ],
    },
    usage: {
      heading: "Cómo consume una freidora de aire",
      paragraphs: [
        "Por dentro es un horno pequeño: una resistencia calienta el aire y un ventilador lo hace circular rápido alrededor de la comida. La potencia de la etiqueta, casi siempre entre 1200 y 1800 W, es la que usa mientras calienta.",
        "Cuando llega a la temperatura elegida, el termostato apaga y prende la resistencia para mantenerla, así que en una sesión completa el consumo real suele quedar por debajo de potencia × minutos. La calculadora usa la cuenta completa: tomala como un techo, no como un promedio.",
        "Su ventaja frente al horno es el tamaño: calienta una cámara de pocos litros, que casi no necesita precalentado.",
      ],
    },
    factors: {
      heading: "Qué hace que la freidora de aire gaste más",
      items: [
        {
          title: "Cocinar en muchas tandas",
          text: "Si la canasta no alcanza, cada tanda suma minutos a potencia completa.",
        },
        {
          title: "Las temperaturas altas",
          text: "A 200 °C la resistencia pasa más tiempo encendida que a 160 °C.",
        },
        {
          title: "Precalentar de más",
          text: "Unos pocos minutos bastan; más tiempo vacía solo calienta aire.",
        },
        {
          title: "Abrir la canasta seguido",
          text: "Cada vez se escapa el aire caliente y la freidora tiene que recuperarlo.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con la freidora de aire",
      items: [
        {
          title: "Llená la canasta sin apretar",
          text: "Una tanda bien acomodada gasta menos que dos a medias, siempre que el aire pueda circular.",
        },
        {
          title: "Encadená las tandas",
          text: "Cociná una después de la otra, aprovechando que la cámara ya está caliente.",
        },
        {
          title: "Preferila al horno en porciones chicas",
          text: "Para dos o tres porciones llega antes a la temperatura y usa menos energía.",
        },
        {
          title: "Limpiá la resistencia y la canasta",
          text: "La grasa acumulada hace que el calor llegue peor a la comida y alarga la cocción.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Cuánto gasta una freidora de aire por uso?",
        answer: (c) =>
          `Una sesión de ${c.scenario("single").dailyTime} con una freidora de ${c.scenario("single").power} consume ${c.scenario("single").monthlyKwh} y cuesta alrededor de ${c.scenario("single").monthlyCost} con la tarifa del ${c.distributor}.`,
      },
      {
        question: "¿Gasta menos que el horno eléctrico?",
        answer: (c) =>
          `Para porciones chicas, sí. En los ejemplos, preparar los mismos platos en un horno eléctrico cuesta unos ${c.difference("oven", "usual").monthlyCost} más al mes, porque el horno es más potente, calienta una cámara mucho más grande y necesita precalentarse.`,
      },
      {
        question: "¿Una freidora de aire consume mucha electricidad?",
        answer: (c) =>
          `Tiene una potencia alta, pero se usa poco tiempo. Con el uso del primer ejemplo suma ${c.scenario("usual").monthlyKwh} al mes, una parte chica de lo que consume un hogar típico de ${c.baseKwh}.`,
      },
      {
        question: "¿El consumo real es menor que el de la calculadora?",
        answer:
          "Suele serlo: el termostato apaga la resistencia por ratos cuando la cámara ya llegó a la temperatura. Si querés afinar, tomá el resultado como el máximo posible, o bajá los minutos a lo que creés que la resistencia pasa encendida.",
      },
    ],
  },
  {
    slug: "ventilador",
    applianceSlug: "ventilador",
    name: "Ventilador",
    title: "Cuánto gasta un ventilador al mes",
    description:
      "Calculá cuánto gasta un ventilador en colones según sus watts, las horas encendido y cuántos tenés, y comparalo con lo que gastaría un aire acondicionado.",
    heading: "¿Cuánto gasta un ventilador?",
    lead: (c) =>
      `Un ventilador de pie de ${c.scenario("night").power} encendido ${c.scenario("night").dailyTime} cada noche consume ${c.scenario("night").monthlyKwh} al mes, unos ${c.scenario("night").monthlyCost} en un recibo del ${c.distributor}. Es de las formas más baratas de pasar el calor en la casa.`,
    examples: {
      heading: "Cuánto gasta un ventilador según el tipo y las horas",
      intro:
        "Un ventilador consume poco por hora. Lo que cambia la cuenta es dejarlo encendido muchas horas o tener varios a la vez:",
      scenarios: [
        {
          id: "night",
          label: "De pie, toda la noche",
          usage: power(90, 8, 0, 30),
        },
        {
          id: "ceiling",
          label: "De techo, en la sala por la tarde",
          usage: power(75, 6, 0, 30),
        },
        {
          id: "allday",
          label: "Encendido día y noche",
          usage: power(90, 24, 0, 30),
        },
        {
          id: "three",
          label: "Tres ventiladores, uno por cuarto",
          usage: power(90, 8, 0, 30, 3),
        },
        {
          id: "ac",
          label: "Un aire acondicionado, las mismas horas de la noche",
          usage: power(1000, 8, 0, 30),
        },
      ],
    },
    usage: {
      heading: "Cómo consume un ventilador",
      paragraphs: [
        "Un ventilador tiene solo un motor que mueve las aspas. No enfría el aire: lo mueve sobre la piel y ayuda a que el sudor se evapore, por eso se siente fresco. Eso explica que use una fracción de la energía de un aire acondicionado.",
        "La potencia de la placa corresponde a la velocidad más alta, y en las bajas consume menos. Los de pie y de mesa suelen estar entre 40 y 100 W, y los de techo con motor de corriente directa pueden quedar por debajo de 35 W.",
        "Como refresca a las personas y no al cuarto, un ventilador encendido en un cuarto vacío es gasto sin ningún beneficio.",
      ],
    },
    factors: {
      heading: "Qué hace que un ventilador gaste más",
      items: [
        {
          title: "La velocidad",
          text: "La máxima usa la potencia completa del motor; la mínima, bastante menos.",
        },
        {
          title: "Las horas encendido",
          text: "Es de los pocos equipos que pasan la noche entera o el día completo encendidos, y esas horas se multiplican.",
        },
        {
          title: "Cuántos hay",
          text: "Uno por cuarto en una casa de tres cuartos triplica la cuenta de uno solo.",
        },
        {
          title: "El tipo de motor",
          text: "Los motores de corriente directa de los ventiladores de techo más nuevos mueven el mismo aire con menos watts.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con el ventilador",
      items: [
        {
          title: "Apagalo al salir del cuarto",
          text: "No baja la temperatura, así que sin nadie al frente no sirve de nada.",
        },
        {
          title: "Combinalo con el aire acondicionado",
          text: "Con el ventilador encendido podés subir el aire un par de grados y sentir lo mismo, y el ventilador gasta mucho menos que el compresor.",
        },
        {
          title: "Usá el temporizador",
          text: "Muchos modelos se apagan solos después de unas horas, cuando ya bajó el calor de la noche.",
        },
        {
          title: "Limpiá las aspas",
          text: "Con polvo acumulado mueven menos aire, y uno termina subiendo la velocidad.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Cuánto gasta un ventilador encendido toda la noche?",
        answer: (c) =>
          `Con ${c.scenario("night").power} durante ${c.scenario("night").dailyTime} son ${c.scenario("night").dailyKwh} por noche y ${c.scenario("night").monthlyKwh} al mes, unos ${c.scenario("night").monthlyCost} con la tarifa del ${c.distributor}.`,
      },
      {
        question:
          "¿Cuánto gasta un ventilador comparado con un aire acondicionado?",
        answer: (c) =>
          `Con las mismas horas, el aire acondicionado del ejemplo consume unas ${c.times("ac", "night")} veces la energía del ventilador, y cuesta ${c.difference("ac", "night").monthlyCost} más al mes.`,
      },
      {
        question: "¿Cuánto gasta un ventilador encendido las 24 horas?",
        answer: (c) =>
          `Unos ${c.scenario("allday").monthlyKwh} al mes, cerca de ${c.scenario("allday").monthlyCost} con la tarifa del ${c.distributor}. Apagarlo cuando no hay nadie en el cuarto es la forma más simple de bajar esa cifra.`,
      },
      {
        question: "¿Gasta más en la velocidad alta?",
        answer:
          "Sí. La velocidad máxima es la potencia de la etiqueta, y en las bajas el motor usa menos. Si en tu casa lo usan en la mínima, el gasto real queda por debajo del resultado de la calculadora.",
      },
    ],
  },
  {
    slug: "computadora",
    applianceSlug: "computadora-de-escritorio",
    name: "Computadora",
    title: "Cuánto gasta una computadora: escritorio y laptop",
    description:
      "Calculá cuánto gasta tu computadora de escritorio o tu laptop en colones según sus watts y las horas de uso, con ejemplos de teletrabajo y videojuegos.",
    heading: "¿Cuánto gasta una computadora?",
    lead: (c) =>
      `Una computadora de escritorio de ${c.scenario("desk").power} usada ${c.scenario("desk").dailyTime} por día, ${c.scenario("desk").days}, consume ${c.scenario("desk").monthlyKwh} al mes; una laptop con el mismo horario, ${c.scenario("laptop").monthlyKwh}. Con la tarifa del ${c.distributor}, la diferencia es de unos ${c.difference("desk", "laptop").monthlyCost} al mes.`,
    examples: {
      heading: "Cuánto gasta una computadora según el equipo y el uso",
      intro:
        "La misma jornada cuesta distinto en una laptop, en una computadora de oficina o en una armada para videojuegos. La calculadora arranca con la de escritorio; para una laptop, elegila en la lista de equipos.",
      scenarios: [
        {
          id: "desk",
          label: "De escritorio, jornada de oficina",
          usage: power(120, 6, 0, 22),
        },
        {
          id: "laptop",
          label: "Laptop, jornada de oficina",
          usage: power(50, 6, 0, 22),
        },
        {
          id: "remote",
          label: "Laptop con monitor externo, teletrabajo",
          usage: power(80, 8, 0, 22),
        },
        {
          id: "gaming",
          label: "Computadora para videojuegos",
          usage: power(400, 4, 0, 30),
        },
        {
          id: "allday",
          label: "De escritorio, encendida día y noche",
          usage: power(120, 24, 0, 30),
        },
      ],
    },
    usage: {
      heading: "Cómo consume una computadora",
      paragraphs: [
        "Una computadora no tiene un consumo fijo: el procesador y la tarjeta gráfica usan más energía cuanto más trabajo tienen. Revisar el correo puede quedarse en una fracción de lo que gasta editar video o jugar.",
        "La fuente de poder de una de escritorio dice cuánto puede entregar como máximo (500, 650 o 750 W), no cuánto consume. Una de oficina suele andar cerca de los 100 W, y el monitor suma lo suyo aparte: unos 20 a 40 W.",
        "Una laptop está hecha para durar con batería, así que cada pieza gasta poco: en trabajo de oficina queda entre 30 y 60 W con la pantalla incluida. Por eso es la opción más barata para el teletrabajo.",
      ],
    },
    factors: {
      heading: "Qué hace que una computadora gaste más",
      items: [
        {
          title: "Lo que estás haciendo",
          text: "Juegos, renderizado y edición de video llevan el procesador y la gráfica al máximo.",
        },
        {
          title: "La tarjeta gráfica",
          text: "En una computadora para videojuegos es la pieza que más consume, a veces más que todo lo demás junto.",
        },
        {
          title: "El monitor",
          text: "En una de escritorio va aparte; uno grande o con el brillo al máximo gasta más.",
        },
        {
          title: "Dejarla encendida sin usar",
          text: "Con la pantalla apagada pero sin suspender, sigue consumiendo buena parte de lo que usa al trabajar.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con la computadora",
      items: [
        {
          title: "Activá la suspensión",
          text: "Que pase a suspensión después de unos 15 minutos sin uso: en ese modo consume apenas unos pocos watts.",
        },
        {
          title: "Apagá la regleta al terminar",
          text: "Parlantes, monitor e impresora siguen consumiendo un poco aunque estén apagados.",
        },
        {
          title: "Usá la laptop para lo liviano",
          text: "Si tenés las dos, la laptop resuelve correo, videollamadas y documentos con mucha menos energía.",
        },
        {
          title: "Bajá el brillo del monitor",
          text: "La pantalla es una parte importante del consumo y casi nunca hace falta al máximo.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Gasta más una laptop o una computadora de escritorio?",
        answer: (c) =>
          `La de escritorio. Con la misma jornada de oficina consume unas ${c.times("desk", "laptop")} veces la energía de la laptop: ${c.scenario("desk").monthlyKwh} contra ${c.scenario("laptop").monthlyKwh} al mes.`,
      },
      {
        question: "¿Cuánto gasta una computadora encendida todo el día?",
        answer: (c) =>
          `Una de escritorio de ${c.scenario("allday").power} encendida las 24 horas consume ${c.scenario("allday").monthlyKwh} al mes, unos ${c.scenario("allday").monthlyCost} con la tarifa del ${c.distributor}. Suspenderla cuando no se usa es el ahorro más fácil.`,
      },
      {
        question: "¿Una fuente de 650 W consume 650 W?",
        answer:
          "No. Es lo máximo que puede entregar, con margen para los picos. El consumo real depende de lo que esté haciendo la computadora, y en trabajo de oficina suele ser una fracción de esa cifra.",
      },
      {
        question: "¿Cuánto consume una computadora para videojuegos?",
        answer: (c) =>
          `Mientras se juega puede usar ${c.scenario("gaming").power} o más, según la tarjeta gráfica. Con ${c.scenario("gaming").dailyTime} diarias son ${c.scenario("gaming").monthlyKwh} al mes, unos ${c.scenario("gaming").monthlyCost}.`,
      },
    ],
  },
  {
    slug: "lavadora",
    applianceSlug: "lavadora",
    name: "Lavadora",
    title: "Cuánto gasta una lavadora por carga y al mes",
    description:
      "Calculá cuánto gasta tu lavadora en colones por carga y al mes según su potencia y cuántas veces lavás, y cuánto suma si además usás secadora.",
    heading: "¿Cuánto gasta una lavadora?",
    lead: (c) =>
      `Una lavadora de ${c.scenario("usual").power} que trabaja ${c.scenario("usual").dailyTime} por carga, ${c.scenario("usual").days}, consume ${c.scenario("usual").monthlyKwh} al mes: unos ${c.scenario("usual").monthlyCost} con la tarifa del ${c.distributor}. Lo que de verdad dispara el gasto de la ropa es calentar el agua o usar secadora.`,
    examples: {
      heading: "Cuánto gasta la lavadora según cuántas cargas lavás",
      intro:
        "Cada carga cuenta por separado. Este es el gasto de algunas rutinas comunes, y lo que suma la secadora cuando se usa después:",
      scenarios: [
        {
          id: "usual",
          label: "Tres cargas por semana",
          usage: power(500, 1, 0, 12),
        },
        {
          id: "daily",
          label: "Una carga diaria",
          usage: power(500, 1, 0, 30),
        },
        {
          id: "single",
          label: "Una sola carga",
          usage: power(500, 1, 0, 1),
        },
        {
          id: "dryer",
          label: "Secadora de ropa, tres cargas por semana",
          usage: power(5000, 1, 0, 12),
        },
      ],
    },
    usage: {
      heading: "Cómo consume una lavadora",
      paragraphs: [
        "Si tu lavadora usa agua fría, la energía se va en el motor que mueve el tambor o el agitador, en la bomba que saca el agua y en el centrifugado final. Una carga completa consume menos que una hora de aire acondicionado.",
        "Los modelos que calientan el agua por dentro tienen una resistencia de varios miles de watts, y ahí cambia todo: calentar el agua puede gastar más que el resto del ciclo. La placa de la máquina dice la potencia con y sin calentador.",
        "La secadora de ropa es otra historia: trabaja con una resistencia grande durante casi una hora por carga, y en una casa que la usa seguido consume mucho más que la lavadora.",
      ],
    },
    factors: {
      heading: "Qué hace que una lavadora gaste más",
      items: [
        {
          title: "Lavar con agua caliente",
          text: "Si la máquina la calienta, es lo que más consume de todo el ciclo.",
        },
        {
          title: "Las cargas a medias",
          text: "Media carga gasta casi lo mismo que una llena, y obliga a lavar más veces.",
        },
        {
          title: "Los programas largos",
          text: "Los ciclos intensivos suman minutos de motor y de bomba.",
        },
        {
          title: "La secadora después",
          text: "Secar con resistencia suele costar varias veces lo que lavar.",
        },
      ],
    },
    tips: {
      heading: "Cómo gastar menos con la lavadora",
      items: [
        {
          title: "Juntá ropa para cargas completas",
          text: "Menos cargas al mes es la forma más directa de bajar la cuenta.",
        },
        {
          title: "Elegí agua fría",
          text: "Los detergentes de hoy limpian bien en frío la ropa de todos los días.",
        },
        {
          title: "Secá al sol cuando se pueda",
          text: "Un tendedero no gasta nada, y en temporada seca la ropa queda lista en pocas horas.",
        },
        {
          title: "Centrifugá bien antes de la secadora",
          text: "La ropa sale con menos agua y la secadora termina antes.",
        },
      ],
    },
    faqs: [
      {
        question: "¿Cuánto gasta una lavadora por carga?",
        answer: (c) =>
          `Una carga de ${c.scenario("single").dailyTime} con una lavadora de ${c.scenario("single").power} consume ${c.scenario("single").monthlyKwh} y cuesta alrededor de ${c.scenario("single").monthlyCost} con la tarifa del ${c.distributor}.`,
      },
      {
        question: "¿Gasta más la lavadora o la secadora?",
        answer: (c) =>
          `La secadora. Con las mismas tres cargas por semana consume unas ${c.times("dryer", "usual")} veces la energía de la lavadora, y cuesta ${c.difference("dryer", "usual").monthlyCost} más al mes.`,
      },
      {
        question: "¿Cuántos watts consume una lavadora?",
        answer:
          "Depende del modelo y del momento del ciclo. Lavando con agua fría, el motor suele andar entre 300 y 700 W, con picos en el centrifugado. Si calienta el agua, la resistencia agrega entre 1500 y 2500 W mientras trabaja.",
      },
      {
        question: "¿Conviene lavar de noche?",
        answer:
          "Con la tarifa residencial común, no cambia nada: el kWh cuesta lo mismo a cualquier hora, y lo que mueve el precio es el bloque, es decir, cuánto consume la casa en todo el mes. La tarifa residencial horaria sí cobra distinto según la hora, pero esta calculadora no la incluye.",
      },
    ],
  },
];

export function getAppliancePage(slug: string): AppliancePage | undefined {
  return APPLIANCE_PAGES.find((page) => page.slug === slug);
}

export function appliancePagePath(page: Pick<AppliancePage, "slug">): string {
  return `/consumo/${page.slug}`;
}
