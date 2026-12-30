import { ApplianceIcon } from "@/components/icons/appliance-icon";
import { getAppliance } from "@/data/appliances";
import {
  appliancePagePath,
  APPLIANCE_PAGES,
} from "@/data/content/appliance-pages";
import type {
  AppliancePage,
  ContentContext,
  ContentText,
} from "@/data/content/types";
import {
  TYPICAL_HOUSEHOLD_KWH,
  TYPICAL_HOUSEHOLD_SOURCE,
} from "@/data/tariffs";
import { formatCrc, formatDate, formatKwh } from "@/domain/format";
import type { ReferenceSource } from "@/domain/types";
import Link from "next/link";
import {
  distributorCosts,
  referenceDistributor,
  resolveText,
  scenarioRows,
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

const ARESEP_TARIFFS: ReferenceSource = {
  label: "ARESEP — Tarifas de electricidad vigentes",
  url: "https://aresep.go.cr/electricidad/tarifas/",
};

/** "Tarifa residencial del ICE, vigente del 1 de enero al 31 de diciembre de 2026". */
export function pricingNote(): string {
  const distributor = referenceDistributor();
  return `Tarifa residencial del ${distributor.name} (${distributor.resolution}, vigente del ${formatDate(distributor.validFrom)} al ${formatDate(distributor.validTo)}), sumada a un hogar típico de ${formatKwh(TYPICAL_HOUSEHOLD_KWH)} al mes. Sin impuestos ni otros cargos del recibo.`;
}

export function resolvedFaqs(page: AppliancePage, context: ContentContext) {
  return page.faqs.map((faq) => ({
    question: faq.question,
    answer: resolveText(faq.answer, context),
  }));
}

function sectionId(page: AppliancePage, part: string): string {
  return `${page.slug}-${part}`;
}

/** Everything below the calculator of a `/consumo/[slug]` page. */
export function ApplianceContent({
  page,
  context,
}: {
  page: AppliancePage;
  context: ContentContext;
}) {
  const rows = scenarioRows(page.examples.scenarios);
  const usual = page.examples.scenarios[0];
  const reference = referenceDistributor();
  const others = APPLIANCE_PAGES.filter((other) => other.slug !== page.slug);
  const appliance = getAppliance(page.applianceSlug);
  const sources = [
    ...(appliance ? [appliance.source] : []),
    reference.source,
    ARESEP_TARIFFS,
    TYPICAL_HOUSEHOLD_SOURCE,
  ];
  const text = (value: ContentText) => resolveText(value, context);

  return (
    <div className="mt-14 space-y-12 sm:mt-20 sm:space-y-16">
      <ContentSection
        id={sectionId(page, "ejemplos")}
        heading={page.examples.heading}
      >
        <p>{text(page.examples.intro)}</p>
        <TableFrame>
          <caption className={tableCaption}>{pricingNote()}</caption>
          <thead>
            <tr>
              <th scope="col" className={headCell}>
                Uso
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
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row" className={rowHeadCell}>
                  <span className="block font-medium">{row.label}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {row.usage}
                  </span>
                </th>
                <td className={numberCell}>
                  {formatKwh(row.result.monthlyKwh)}
                </td>
                <td className={numberCell}>
                  <span className="block font-semibold">
                    {formatCrc(row.result.monthlyCost)}
                  </span>
                  <span className="mt-0.5 block text-xs whitespace-normal text-ink-muted">
                    {formatCrc(row.result.yearlyCost)} al año
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </TableFrame>

        {usual ? (
          <>
            <h3 className="pt-4 text-lg font-semibold text-ink">
              El primer ejemplo, con cada distribuidora
            </h3>
            <TableFrame>
              <caption className={tableCaption}>
                {rows[0]?.usage}. Cada kWh se cobra en el bloque de la tarifa
                residencial donde cae, por eso el costo cambia de una empresa a
                otra.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={headCell}>
                    Distribuidora
                  </th>
                  <th scope="col" className={`${headCell} text-right`}>
                    Costo al mes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {distributorCosts(usual.usage).map(
                  ({ distributor, monthlyCost }) => (
                    <tr key={distributor.id}>
                      <th scope="row" className={rowHeadCell}>
                        <span className="font-medium">{distributor.name}</span>
                        <span className="block text-xs text-ink-muted">
                          {distributor.fullName}
                        </span>
                      </th>
                      <td className={numberCell}>{formatCrc(monthlyCost)}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </TableFrame>
          </>
        ) : null}
      </ContentSection>

      <ContentSection
        id={sectionId(page, "consumo")}
        heading={page.usage.heading}
      >
        {page.usage.paragraphs.map((paragraph) => {
          const value = text(paragraph);
          return <p key={value}>{value}</p>;
        })}
      </ContentSection>

      <ContentSection
        id={sectionId(page, "factores")}
        heading={page.factors.heading}
      >
        <PointList
          items={page.factors.items.map((item) => ({
            title: item.title,
            text: text(item.text),
          }))}
        />
      </ContentSection>

      <ContentSection
        id={sectionId(page, "consejos")}
        heading={page.tips.heading}
      >
        <PointList
          items={page.tips.items.map((item) => ({
            title: item.title,
            text: text(item.text),
          }))}
        />
      </ContentSection>

      <ContentSection
        id={sectionId(page, "preguntas")}
        heading="Preguntas frecuentes"
      >
        <FaqList faqs={resolvedFaqs(page, context)} />
      </ContentSection>

      <ContentSection
        id={sectionId(page, "otros")}
        heading="Calculá otros equipos"
      >
        <ul className="flex flex-wrap gap-2.5">
          {others.map((other) => {
            const icon = getAppliance(other.applianceSlug)?.icon;
            return (
              <li key={other.slug}>
                <Link
                  href={appliancePagePath(other)}
                  className="inline-flex min-h-control items-center gap-2 rounded-md bg-surface px-3.5 text-sm font-medium text-ink shadow-soft ring-1 ring-line transition-colors duration-(--motion-fast) hover:text-primary hover:ring-primary"
                >
                  {icon ? (
                    <ApplianceIcon
                      name={icon}
                      className="size-4 text-primary"
                    />
                  ) : null}
                  {other.name}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/"
              className="inline-flex min-h-control items-center rounded-md px-3.5 text-sm font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline"
            >
              Todos los electrodomésticos
            </Link>
          </li>
        </ul>
      </ContentSection>

      <ContentSection id={sectionId(page, "fuentes")} heading="Fuentes">
        <SourceList sources={sources} />
      </ContentSection>
    </div>
  );
}
