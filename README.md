# Consumo CR

**How much does each appliance cost on your electricity bill in Costa Rica?** Consumo CR is a free, fully static
calculator that turns watts and hours into colones, using the official residential tariffs of the eight Costa Rican
distributors, billed block by block the way ARESEP publishes them. Nothing you type leaves your browser.

**Live:** [consumo.ediloaz.com](https://consumo.ediloaz.com)

![The calculator on desktop: appliance picker, usage form and the monthly cost in colones](docs/screenshots/calculator-desktop.png)

## Features

- **Live calculator.** Pick one of 19 appliances (or a custom one), adjust power, quantity, hours, minutes and days per
  month, and the monthly, yearly, daily and hourly cost updates as you type. No "Calculate" button, no sign-up.
- **Two ways to measure.** Power × time, or the monthly kWh printed on the energy label (the better estimate for
  fridges and air conditioners, whose compressors cycle on and off).
- **Official tariffs by blocks.** CNFL, ICE and JASEC up front, ESPH, Coopelesca, Coopeguanacaste, Coopesantos and
  Coopealfaroruiz one tap away, plus "Other" for a manual flat ₡/kWh price. Each distributor shows its resolution, the
  dates the tariff is valid and the block your consumption lands in.
- **"How much could you save?"** A slider for less daily use (or a percentage cut in label mode) shows the saving per
  month and per year, in colones, kWh and percent.
- **My home.** Add appliances to a household list with a shared tariff: total bill, each appliance's share, the
  biggest consumer and proportional bars. Saved in `localStorage`, validated on read, and erasable with one button.
- **Share.** WhatsApp, copy a plain-text summary, or copy a link that reopens the calculator with the same appliance
  and settings (validated URL parameters; the household is never shared).
- **Indexable content.** Seven appliance pages (air conditioner, electric shower, fridge, air fryer, fan, computer,
  washing machine) with worked examples, a per-distributor comparison, tips and FAQ. Every figure is computed from the
  same engine at build time, so a new tariff schedule updates the copy too.
- **Accessible and mobile first.** Keyboard operable end to end, visible focus, `prefers-reduced-motion`, large touch
  targets and numeric keyboards on mobile, Spanish (Costa Rica) copy.

| Mobile                                                               | My home                                                                          |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| ![The calculator on a phone](docs/screenshots/calculator-mobile.png) | ![My home with four appliances and their shares](docs/screenshots/household.png) |

| Distributor and tariff                                                                              | Appliance page                                                   |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![The distributor picker with the CNFL residential tariff](docs/screenshots/distributor-picker.png) | ![The electric shower page](docs/screenshots/appliance-page.png) |

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, static generation) and React 19
- TypeScript in `strict` mode
- Tailwind CSS 4, self-hosted variable fonts (Space Grotesk and Inter, subset with the colón sign ₡) and
  [Lucide](https://lucide.dev) icons plus a few hand-drawn SVG ones
- Vitest and React Testing Library
- ESLint and Prettier
- pnpm, GitHub Actions and Vercel

No database, no API, no analytics and no cookies.

## Architecture

```
src/
├── domain/       Pure TypeScript: validation, usage, tariffs, savings, household,
│                 share links and storage parsing. No React, no browser APIs
│                 (an ESLint rule enforces it).
├── data/         The appliance catalog, the tariff schedule (tariffs.ts) and the
│                 copy of the content pages.
├── components/   Client components: the calculator, My home, sharing and UI
│                 primitives.
└── app/          Routes, layout, metadata, JSON-LD, sitemap and robots, and the
                  server-rendered content sections (_content, _seo).
```

- **Everything is prerendered.** `/` and the seven `/consumo/[slug]` pages are static HTML built at deploy time; there
  are no server functions, route handlers, server actions or middleware.
- **One interactive island per page.** The calculator, My home and the share actions are a single client component;
  the rest of the page (copy, tables, FAQ) is server-rendered and ships no JavaScript. The content reads fine with
  JavaScript disabled, and the static HTML already shows the default calculation.
- **State.** The form keeps the text of each field as typed (comma decimals included) and derives validation and
  results on render; there are no effects. My home lives in `localStorage` behind a small external store; share links
  are read only after hydration, so the static HTML always hydrates as is.
- **Canonical URLs.** Calculator parameters never create indexable pages: every URL declares its clean canonical.

## Calculation methodology

The engine works at full precision and rounds only when presenting numbers (colones with `Intl.NumberFormat('es-CR')`).

**Energy.**

```
dailyHours  = hours + minutes / 60
dailyKwh    = watts / 1000 × dailyHours × quantity
monthlyKwh  = dailyKwh × daysPerMonth        (label mode: label kWh × quantity)
```

**The bill, by blocks.** ARESEP's 2026 residential schedule (resolution RE-0072-IE-2025, valid from 2026-01-01 to
2026-12-31) uses two structures:

| Structure                                     | Distributors                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------- |
| Minimum charge for the first kWh, then blocks | CNFL, JASEC, Coopeguanacaste, Coopealfaroruiz (30 kWh), Coopesantos (40 kWh) |
| A fixed charge per block plus ₡/kWh per block | ICE, ESPH, Coopelesca (demand below 10 kW)                                   |

Both are billed the same way: every kWh pays the price of the block it falls in, and the month pays a single fixed
charge, the one of the block where the total ends (a minimum charge applies to every month). This incremental reading
was checked against a bill example published by a distributor.

For example, 250 kWh with CNFL is ₡1 744,80 (first 30 kWh) + 170 × ₡58,16 + 50 × ₡89,24 = **₡16 094**.

**What one appliance costs.** Because the price per kWh depends on the whole household, an appliance is priced on top
of a base: the rest of My home or, when it is empty, a typical household of 250 kWh per month (the average ARESEP
uses).

```
applianceCost = bill(base + appliance kWh) − bill(base)
```

The default example, a 1000 W air conditioner used 8 hours a day for 30 days (240 kWh), costs
bill(490 kWh) − bill(250 kWh) = ₡45 590,79 − ₡18 617,03 = **₡26 974** per month with ICE. The minimum charge is never
billed in full to a single appliance, and the calculator says which block the extra kWh falls in.

**Savings** are what the bill goes down: bill(base + before) − bill(base + after). They are never negative and never
larger than the original cost; with zero current use the saving is zero.

**My home** costs `bill(total kWh)`. Each appliance takes the share of that bill that matches its share of the energy,
so the parts always add up to the total.

**Other.** With "Other", cost is simply kWh × the price typed in. Yearly cost is monthly × 12; the hourly cost (power
mode only) uses the effective price per kWh of the result.

## Assumptions and limitations

- **Estimates, not a bill.** Results cover the energy charge only. VAT, street lighting, the fire department levy and
  other bill items are left out.
- **Residential tariff only.** The time-of-use and prepaid residential tariffs, commercial and industrial tariffs and
  the demand-based (kW) scheme for homes above 10 kW are not modelled.
- **Tariffs are updated by hand.** ARESEP sets them once a year (and may adjust them during it). The current schedule
  lives in a single file, `src/data/tariffs.ts`; a new one means editing that file and the few test assertions that
  pin current figures.
- **Reference power values are typical values** from public sources (CNFL, utility and extension-service tables,
  manufacturer data), listed per appliance. The label on your own appliance always wins, and every field can be edited.
- **Nominal power is not constant consumption** for appliances with a compressor (air conditioners, fridges): the
  calculator warns about it and offers the label kWh mode.
- **The 250 kWh base** is a national average. Your own My home list gives a more accurate base for your home.

## Local development

Requires Node 24 (see `.nvmrc`) and pnpm through Corepack.

```bash
corepack enable
pnpm install
pnpm dev            # http://localhost:3000
```

| Command              | What it does                         |
| -------------------- | ------------------------------------ |
| `pnpm dev`           | Development server                   |
| `pnpm build`         | Production build                     |
| `pnpm start`         | Serve the production build           |
| `pnpm lint`          | ESLint and Prettier check            |
| `pnpm format`        | Format every file with Prettier      |
| `pnpm typecheck`     | TypeScript type check                |
| `pnpm test`          | Unit and component tests             |
| `pnpm test:coverage` | Tests with coverage for `src/domain` |

## Testing

- **Domain:** every formula, validation rule and tariff edge (block boundaries for each structure, fractions,
  monotonicity, NaN and negative input), the reference cases with a flat ₡100/kWh tariff, savings, My home totals,
  storage parsing and migration, and share link round trips. Coverage of `src/domain` is enforced at 90%.
- **Data:** the catalog and the tariff schedule (contiguous blocks, positive prices, ISO dates, minimum charge equal
  to its kWh × the next price).
- **Components:** the calculator, My home and sharing with React Testing Library, including server rendering followed
  by hydration without recoverable errors.
- **Content and SEO:** every page title, description and heading is unique, no paragraph repeats across pages, and the
  metadata, canonical URLs and structured data are present.

CI (GitHub Actions) runs lint, type check, tests and the production build on every push and pull request.

## Deployment

The site is deployed on [Vercel](https://vercel.com) through its Git integration, with no `vercel.json`: `main` is
production at [consumo.ediloaz.com](https://consumo.ediloaz.com) and pull requests get preview deployments. Every
route is prerendered and served from Vercel's edge cache.

## License

[MIT](LICENSE)
