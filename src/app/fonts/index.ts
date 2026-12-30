import localFont from "next/font/local";

// Self-hosted variable fonts (`wght` axis), so the build needs no network.
// Subset: Latin plus the colón sign (₡), which the stock Latin subsets lack.
// Licenses (SIL OFL 1.1) live next to the files.

/** Display face: headings and the large amounts. */
export const spaceGrotesk = localFont({
  src: "./space-grotesk-latin-wght.woff2",
  weight: "300 700",
  style: "normal",
  display: "swap",
  variable: "--font-space-grotesk",
  adjustFontFallback: "Arial",
});

/** Text face: interface and body copy. Trimmed to the weights in use. */
export const inter = localFont({
  src: "./inter-latin-wght.woff2",
  weight: "400 600",
  style: "normal",
  display: "swap",
  variable: "--font-inter",
  adjustFontFallback: "Arial",
});
