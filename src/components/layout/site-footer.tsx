import {
  appliancePagePath,
  APPLIANCE_PAGES,
} from "@/data/content/appliance-pages";
import { AUTHOR_URL, REPOSITORY_URL } from "@/site";
import { ArrowUpRight, CodeXml } from "lucide-react";
import Link from "next/link";

const PUENTES_URL = "https://puentes.ediloaz.com";
const LABOR_CALCULATOR_URL = "https://calculadora-laboral.ediloaz.com";

const link =
  "inline-flex min-h-tap items-center gap-1.5 rounded-xs font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline";

/** Quiet footer: the appliance pages, sibling tools in context, author and source. */
export function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-line bg-sunken">
      <div className="mx-auto w-full max-w-page space-y-6 px-4 py-8 text-sm text-ink-muted sm:px-6">
        <nav aria-labelledby="pie-equipos">
          <h2
            id="pie-equipos"
            className="font-sans text-sm font-semibold text-ink"
          >
            Cuánto consume cada equipo
          </h2>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
            {APPLIANCE_PAGES.map((page) => (
              <li key={page.slug}>
                <Link href={appliancePagePath(page)} className={link}>
                  {page.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="max-w-3xl">
          ¿Planeando vacaciones? En{" "}
          <a href={PUENTES_URL} className={link}>
            Puentes CR
          </a>{" "}
          ves qué días pedir para aprovechar los feriados. Y para el aguinaldo,
          las vacaciones o la liquidación, está la{" "}
          <a href={LABOR_CALCULATOR_URL} className={link}>
            Calculadora laboral de Costa Rica
          </a>
          .
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          <li>
            <a href={AUTHOR_URL} className={link}>
              Hecho por ediloaz
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </li>
          <li>
            <a href={REPOSITORY_URL} className={link}>
              <CodeXml aria-hidden className="size-4" />
              Código abierto en GitHub
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
