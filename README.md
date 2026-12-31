# Stillgood

A vintage-only resale marketplace with themed seller stores. This is a portfolio
project in progress, and Stripe runs in test mode only.

**Status:** milestone 5, checkout and hold. Sellers can open a styled store and publish items.
Guests can hold an item for 10 minutes, pay with a Stripe test card and follow a private link
to their order. The shared colors, type and components are shown at `/design`. See [the build plan](docs/build-plan.md) for what comes next.

## Run it locally

You need Node 24 (`nvm use`), pnpm and a Postgres database, such as a free Neon project.

1. Run `pnpm install`.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL` and `BETTER_AUTH_SECRET`.
3. Run `pnpm db:migrate`.
4. Run `pnpm dev` and open http://localhost:3000.

Emails are not sent locally. Each one is saved as a text file in `.emails/`, so open the
newest file to follow its link.

Photos are saved in `.photos/` unless `BLOB_READ_WRITE_TOKEN` is set. If your database is
shared with previews, use the token of the preview photo store so both show the same photos.

To pay locally, add the two Stripe test keys to `.env.local`. Card details go straight to
Stripe. The test card is 4242 4242 4242 4242 with any future date and any 3-digit code.

Publishing needs payouts, which arrive in milestone 6. Until then, set
`TEST_PAYOUTS_CONNECTED=true` on the server to publish.

## Run the tests

Tests use their own Postgres database, because they delete every row in it.

1. Create it once with `createdb stillgood_test`.
2. Set `TEST_DATABASE_URL` in `.env.local`. The database name must end in `_test`.
3. Run `pnpm test`, then `pnpm build` and `pnpm test:e2e`. Run them one after the other,
   because both use the same database.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the app for development |
| `pnpm lint` and `pnpm typecheck` | Check code style and types |
| `pnpm test` | Runs unit tests and database tests. Needs `TEST_DATABASE_URL` |
| `pnpm build` then `pnpm test:e2e` | Runs browser and accessibility tests against the production build |
| `pnpm build` then `pnpm test:stripe` | Pays with test cards in the real Stripe sandbox. Needs the Stripe test keys in `.env.local`, and never runs in CI |
| `pnpm build:vercel` | Used by Vercel. Applies migrations first, for production only |
| `pnpm db:generate` | Writes a migration from changes to the schema |
| `pnpm db:migrate` | Applies migrations to the database in `DATABASE_URL` |

Browser tests need Chromium once: `pnpm exec playwright install chromium`.

## Documents

- [Build plan](docs/build-plan.md)
- [User flows](docs/user-flows.md)
- [Data model](docs/data-model.md)
- [Visual guidelines](docs/visual-guidelines.md)
