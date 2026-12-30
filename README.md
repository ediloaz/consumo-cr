# Consumo CR

Electricity usage calculator for Costa Rica: how much energy each appliance uses and what it costs on the power bill.
A fully static Next.js site — nothing leaves the browser.

## Stack

Next.js (App Router, static generation) · React · TypeScript · Tailwind CSS · Vitest + React Testing Library · ESLint +
Prettier · pnpm · GitHub Actions.

## Scripts

Requires Node 24 (see `.nvmrc`) and pnpm (`corepack enable`).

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

## License

[MIT](LICENSE)
