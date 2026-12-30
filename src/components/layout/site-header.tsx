import { Logo } from "@/components/brand/logo";
import { SITE_NAME } from "@/site";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-page items-center justify-between gap-4 px-4 pt-4 sm:px-6 sm:pt-6">
      <Link
        href="/"
        // Above the fold on every page: a viewport prefetch would compete with the page's own load.
        prefetch={false}
        aria-label={`${SITE_NAME}, inicio`}
        className="-m-1 rounded-md p-1"
      >
        <Logo />
      </Link>
      <p className="hidden text-sm text-ink-muted sm:block">
        Electricidad en colones, equipo por equipo
      </p>
    </header>
  );
}
