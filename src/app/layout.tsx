import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { HOME_COPY } from "@/data/content/home";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AUTHOR_URL, SITE_NAME, SITE_URL } from "@/site";
import { inter, spaceGrotesk } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: HOME_COPY.description,
  applicationName: SITE_NAME,
  authors: [{ name: "ediloaz", url: AUTHOR_URL }],
  creator: "ediloaz",
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#f5f7f6",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CR" className={`${spaceGrotesk.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#contenido"
          className="sr-only rounded-md bg-surface font-semibold text-primary shadow-soft focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
