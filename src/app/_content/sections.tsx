import { ExternalLink } from "@/components/ui/external-link";
import type { ReferenceSource } from "@/domain/types";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/*
 * Building blocks of the content below the calculator. Server Components
 * only: all of it is in the static HTML and none of it ships JavaScript.
 */

export function ContentSection({
  id,
  heading,
  children,
}: {
  id: string;
  heading: string;
  children: ReactNode;
}) {
  return (
    // Below the calculator, so the browser skips its layout and paint until
    // it scrolls near the viewport.
    <section
      aria-labelledby={id}
      className="scroll-mt-6 border-t border-line pt-10 [contain-intrinsic-size:auto_40rem] [content-visibility:auto] sm:pt-12"
    >
      <h2
        id={id}
        className="max-w-3xl text-2xl leading-tight font-semibold text-ink sm:text-[1.75rem]"
      >
        {heading}
      </h2>
      <div className="mt-5 max-w-3xl space-y-4 text-base text-ink-muted">
        {children}
      </div>
    </section>
  );
}

/** A heading and a short explanation per item: factors and tips. */
export function PointList({
  items,
}: {
  items: readonly { title: string; text: string }[];
}) {
  return (
    <dl className="grid gap-x-8 gap-y-5 pt-1 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.title} className="border-l-2 border-primary pl-4">
          <dt className="font-semibold text-ink">{item.title}</dt>
          <dd className="mt-1">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Questions and answers, always open: the same text the FAQ markup carries. */
export function FaqList({
  faqs,
}: {
  faqs: readonly { question: string; answer: string }[];
}) {
  return (
    <div className="divide-y divide-line">
      {faqs.map((faq) => (
        <div key={faq.question} className="py-5 first:pt-1 last:pb-0">
          <h3 className="text-lg leading-snug font-semibold text-ink">
            {faq.question}
          </h3>
          <p className="mt-2">{faq.answer}</p>
        </div>
      ))}
    </div>
  );
}

export function SourceList({
  sources,
}: {
  sources: readonly ReferenceSource[];
}) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm marker:text-line-strong">
      {sources.map((source) => (
        <li key={source.url}>
          <ExternalLink
            href={source.url}
            className="text-primary hover:text-primary-hover"
          >
            {source.label}
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}

/** A table on a surface, with its caption as the note below it. */
export function TableFrame({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl bg-surface shadow-soft ring-1 ring-line">
      <table className="w-full caption-bottom border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  );
}

export const tableCaption =
  "border-t border-line px-3 py-3 text-left text-xs text-ink-muted sm:px-4";
export const headCell =
  "bg-sunken px-3 py-2.5 text-xs font-semibold text-ink-muted sm:px-4";
export const rowHeadCell = "px-3 py-3 align-top font-normal text-ink sm:px-4";
export const numberCell =
  "px-3 py-3 text-right align-top whitespace-nowrap text-ink tabular-nums sm:px-4";

export function Breadcrumbs({ current }: { current: string }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-muted">
        <li className="flex items-center gap-1">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex min-h-tap items-center rounded-xs font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline"
          >
            Inicio
          </Link>
          <ChevronRight aria-hidden className="size-4" />
        </li>
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
