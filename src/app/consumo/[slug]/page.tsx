import { CalculatorApp } from "@/components/calculator-app/calculator-app";
import { configForAppliance } from "@/components/calculator/state";
import {
  appliancePagePath,
  APPLIANCE_PAGES,
  getAppliancePage,
} from "@/data/content/appliance-pages";
import type { AppliancePage } from "@/data/content/types";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ApplianceContent,
  resolvedFaqs,
} from "../../_content/appliance-content";
import {
  contentContext,
  resolveText,
  scenarioMap,
} from "../../_content/figures";
import { Breadcrumbs } from "../../_content/sections";
import { contentLastModified } from "../../_seo/last-modified";
import { JsonLd } from "../../_seo/json-ld";
import { pageMetadata, type PageMeta } from "../../_seo/metadata";
import {
  breadcrumbNode,
  faqNode,
  jsonLdGraph,
  webPageNode,
} from "../../_seo/structured-data";

interface Props {
  params: Promise<{ slug: string }>;
}

/** Only the pages in the data exist: any other slug is a 404. */
export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return APPLIANCE_PAGES.map((page) => ({ slug: page.slug }));
}

function metaOf(page: AppliancePage): PageMeta {
  return {
    path: appliancePagePath(page),
    title: page.title,
    description: page.description,
  };
}

async function pageOf(params: Props["params"]): Promise<AppliancePage> {
  const page = getAppliancePage((await params).slug);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(metaOf(await pageOf(params)));
}

export default async function AppliancePageRoute({ params }: Props) {
  const page = await pageOf(params);
  const meta = metaOf(page);
  const context = contentContext(scenarioMap(page.examples.scenarios));

  return (
    <div className="mx-auto w-full max-w-page px-4 pt-6 pb-12 sm:px-6 sm:pt-10 lg:pb-20">
      <JsonLd
        data={jsonLdGraph([
          webPageNode(meta, contentLastModified()),
          breadcrumbNode(meta.path, [
            { name: "Inicio", path: "/" },
            { name: page.name, path: meta.path },
          ]),
          faqNode(meta.path, resolvedFaqs(page, context)),
        ])}
      />
      <div className="mb-6 max-w-2xl sm:mb-8">
        <Breadcrumbs current={page.name} />
        <h1 className="mt-2 text-3xl leading-tight font-semibold text-ink sm:text-4xl">
          {page.heading}
        </h1>
        <p className="mt-3 text-base text-ink-muted">
          {resolveText(page.lead, context)}
        </p>
      </div>
      <CalculatorApp initialConfig={configForAppliance(page.applianceSlug)} />
      <ApplianceContent page={page} context={context} />
    </div>
  );
}
