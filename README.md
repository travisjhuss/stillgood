# Stillgood

A vintage-only resale marketplace with themed seller stores. This is a portfolio
project in progress, and Stripe runs in test mode only.

**Status:** milestone 1, design basics. The shared colors, type and components are
shown at `/design`. See [the build plan](docs/build-plan.md) for what comes next.

## Run it locally

You need Node 24 (`nvm use`), pnpm and a Postgres database, such as a free Neon project.

1. Run `pnpm install`.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`.
3. Run `pnpm db:migrate`.
4. Run `pnpm dev` and open http://localhost:3000.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the app for development |
| `pnpm lint` and `pnpm typecheck` | Check code style and types |
| `pnpm test` | Runs unit tests and database tests. Needs `DATABASE_URL` |
| `pnpm build` then `pnpm test:e2e` | Runs browser and accessibility tests against the production build |
| `pnpm db:generate` | Writes a migration from changes to the schema |
| `pnpm db:migrate` | Applies migrations to the database in `DATABASE_URL` |

Browser tests need Chromium once: `pnpm exec playwright install chromium`.

## Documents

- [Build plan](docs/build-plan.md)
- [User flows](docs/user-flows.md)
- [Data model](docs/data-model.md)
- [Visual guidelines](docs/visual-guidelines.md)
