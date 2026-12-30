import { SiteHeader } from "@/components/layout/site-header";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE_NAME, SITE_URL } from "@/site";
import { inter, spaceGrotesk } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description:
    "Calculá cuánto consume y cuánto te cuesta cada electrodoméstico en Costa Rica.",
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
      </body>
    </html>
  );
}
