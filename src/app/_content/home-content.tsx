import { HOME_COPY } from "@/data/content/home";
import type { HomeContext, HomeText } from "@/data/content/types";
import {
  DISTRIBUTORS,
  TYPICAL_HOUSEHOLD_KWH,
  TYPICAL_HOUSEHOLD_SOURCE,
  type Distributor,
} from "@/data/tariffs";
import {
  formatCrc,
  formatDate,
  formatKwh,
  formatPricePerKwh,
} from "@/domain/format";
import type { ReferenceSource, TariffBlock } from "@/domain/types";
import Link from "next/link";
import {
  referenceDistributor,
  referenceRows,
  resolveText,
  tariffSummaries,
} from "./figures";
import {
  ContentSection,
  FaqList,
  headCell,
  numberCell,
  PointList,
  rowHeadCell,
  SourceList,
  tableCaption,
  TableFrame,
} from "./sections";

const OFFICIAL_SOURCES: readonly ReferenceSource[] = [
  {
    label: "ARESEP — Tarifas de electricidad vigentes",
    url: "https://aresep.go.cr/electricidad/tarifas/",
  },
  referenceDistributor().source,
  TYPICAL_HOUSEHOLD_SOURCE,
  {
    label: "CNFL — Calculadora energética",
    url: "https://www.cnfl.go.cr/interes/eficiencia-energetica/servicios-de-sensibilizacion-ee/calculadora-energetica",
  },
];

export function resolvedHomeFaqs(context: HomeContext) {
  return HOME_COPY.faqs.map((faq) => ({
    question: faq.question,
    answer: resolveText(faq.answer, context),
  }));
}

/** "0 a 140 kWh: ₡1 147,43 de cargo fijo y ₡56,14 por kWh" */
function blockLines(distributor: Distributor): string[] {
  let from = 0;
  return distributor.tariff.blocks.map((block: TariffBlock) => {
    const range =
      block.upToKwh === null
        ? `${formatKwh(from)} y más`
        : `${from} a ${formatKwh(block.upToKwh)}`;
    const parts = [
      block.fixedCharge !== undefined
        ? block.pricePerKwh === undefined
          ? `cargo mínimo de ${formatPricePerKwh(block.fixedCharge)}`
          : `${formatPricePerKwh(block.fixedCharge)} de cargo fijo`
        : null,
      block.pricePerKwh !== undefined
        ? `${formatPricePerKwh(block.pricePerKwh)} por kWh`
        : null,
    ].filter(Boolean);
    if (block.upToKwh !== null) from = block.upToKwh + 1;
    return `${range}: ${parts.join(" y ")}`;
  });
}

const sectionLink =
  "font-medium text-primary underline underline-offset-2 hover:text-primary-hover";

/** Everything below the calculator of the home page. */
export function HomeContent({ context }: { context: HomeContext }) {
  const copy = HOME_COPY;
  const text = (value: HomeText) => resolveText(value, context);
  const reference = referenceDistributor();
  const validity = `vigente del ${formatDate(reference.validFrom)} al ${formatDate(reference.validTo)} según la resolución ${reference.resolution} de ARESEP`;

  return (
    <div className="mt-14 space-y-12 sm:mt-20 sm:space-y-16">
      <ContentSection id="como-funciona" heading={copy.steps.heading}>
        <ol className="grid gap-x-8 gap-y-5 pt-1 sm:grid-cols-2">
          {copy.steps.items.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-md bg-lime font-display text-sm font-semibold text-ink"
              >
                {index + 1}
              </span>
              <span>
                <span className="block font-semibold text-ink">
                  {step.title}
                </span>
                <span className="mt-1 block">{text(step.text)}</span>
              </span>
            </li>
          ))}
        </ol>
      </ContentSection>

      <ContentSection id="watts-y-kwh" heading={copy.watts.heading}>
        {copy.watts.paragraphs.map((paragraph) => {
          const value = text(paragraph);
          return <p key={value}>{value}</p>;
        })}
        <p className="rounded-lg bg-sunken px-4 py-3 font-display text-lg font-semibold text-ink">
          {copy.watts.formula}
        </p>
        <p>{text(copy.watts.example)}</p>
        <p>
          {text(copy.watts.billing)}{" "}
          <Link href="/consumo/aire-acondicionado" className={sectionLink}>
            Mirá cuánto gasta un aire acondicionado según cómo lo usás
          </Link>
          .
        </p>
      </ContentSection>

      <ContentSection id="precio-del-kwh" heading={copy.price.heading}>
        {copy.price.paragraphs.map((paragraph) => {
          const value = text(paragraph);
          return <p key={value}>{value}</p>;
        })}
        <TableFrame>
          <caption className={tableCaption}>
            Tarifa residencial (T-RE) de cada distribuidora, {validity}. Solo la
            energía: sin impuestos ni otros cargos del recibo. No incluye la
            residencial horaria ni la prepago.
          </caption>
          <thead>
            <tr>
              <th scope="col" className={headCell}>
                Distribuidora
              </th>
              <th scope="col" className={`${headCell} text-right`}>
                Promedio por kWh
              </th>
              <th scope="col" className={`${headCell} text-right`}>
                100 kWh más
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tariffSummaries().map((summary) => (
              <tr key={summary.distributor.id}>
                <th scope="row" className={`${rowHeadCell} font-medium`}>
                  {summary.distributor.name}
                </th>
                <td className={numberCell}>
                  <span className="block font-semibold">
                    {formatPricePerKwh(summary.averagePerKwh)}
                  </span>
                  <span className="mt-0.5 block text-xs whitespace-normal text-ink-muted">
                    {formatCrc(summary.bill)} por{" "}
                    {formatKwh(TYPICAL_HOUSEHOLD_KWH)}
                  </span>
                </td>
                <td className={numberCell}>{formatCrc(summary.next100Kwh)}</td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
        <details className="group rounded-xl bg-surface ring-1 ring-line">
          <summary className="flex min-h-control cursor-pointer items-center px-4 font-semibold text-ink marker:text-primary">
            Ver los bloques de cada distribuidora
          </summary>
          <div className="grid gap-x-8 gap-y-5 border-t border-line px-4 py-4 text-sm sm:grid-cols-2">
            {DISTRIBUTORS.map((distributor) => (
              <div key={distributor.id}>
                <h3 className="font-semibold text-ink">
                  {distributor.name}
                  <span className="block text-xs font-normal text-ink-muted">
                    {distributor.fullName}
                  </span>
                </h3>
                <ul className="mt-2 space-y-1 tabular-nums">
                  {blockLines(distributor).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </ContentSection>

      <ContentSection id="consumo-por-equipo" heading={copy.reference.heading}>
        <p>{text(copy.reference.intro)}</p>
        <TableFrame>
          <caption className={tableCaption}>
            Con la tarifa residencial del {reference.name}, {validity}. Cada
            equipo trae su fuente en la calculadora.
          </caption>
          <thead>
            <tr>
              <th scope="col" className={headCell}>
                Equipo y uso típico
              </th>
              <th scope="col" className={`${headCell} text-right`}>
                Energía al mes
              </th>
              <th scope="col" className={`${headCell} text-right`}>
                Costo al mes
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {referenceRows().map((row) => (
              <tr key={row.slug}>
                <th scope="row" className={rowHeadCell}>
                  {row.path ? (
                    <Link href={row.path} className={`block ${sectionLink}`}>
                      {row.name}
                    </Link>
                  ) : (
                    <span className="block font-medium">{row.name}</span>
                  )}
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {row.usage}
                  </span>
                </th>
                <td className={numberCell}>
                  {formatKwh(row.result.monthlyKwh)}
                </td>
                <td className={`${numberCell} font-semibold`}>
                  {formatCrc(row.result.monthlyCost)}
                </td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
        <p>{copy.reference.outro}</p>
      </ContentSection>

      <ContentSection id="ahorro" heading={copy.tips.heading}>
        <PointList
          items={copy.tips.items.map((item) => ({
            title: item.title,
            text: text(item.text),
          }))}
        />
      </ContentSection>

      <ContentSection id="preguntas" heading="Preguntas frecuentes">
        <FaqList faqs={resolvedHomeFaqs(context)} />
      </ContentSection>

      <ContentSection id="fuentes" heading="Fuentes oficiales">
        <p className="text-sm">
          ARESEP fija las tarifas eléctricas de Costa Rica; tu recibo dice cuál
          es tu distribuidora y en qué bloque terminó el mes.
        </p>
        <SourceList sources={OFFICIAL_SOURCES} />
      </ContentSection>
    </div>
  );
}
