# Stillgood milestone 0: decision report

For the Claude agent that keeps Travis's decision log. Written December 30, 2026 by Claude Code, which built this milestone.

How to read "Who": Claude Code proposed most of these in one plan. Travis answered "also move the docs and update the plan as you outlined", which Claude Code took as approval of the plan. Travis did not discuss most choices one by one, so check with him before writing an interview line that says he weighed the options.

## Decisions for milestone 0

### 1. Use Node 24
- **Status:** decided
- **Context:** Travis's machine had Node 23.6, which the current Vitest does not support.
- **Options:** stay on 23 with older tools, or move to 24.
- **Why:** Node 24 is a long-term support release and works with every tool chosen.
- **Tradeoff:** Node 23.6 is still installed, so Travis has to run `nvm use` in this project.
- **Who:** Claude Code's suggestion, accepted with the plan

### 2. Use TypeScript 6.0, not the latest 7.1
- **Status:** decided
- **Context:** the ESLint config made for Next.js supports TypeScript below 6.1 only.
- **Options:** TypeScript 7.1 with an unsupported lint setup, or 6.0.
- **Why:** lint and type checks run on every push, so they should use a supported combination.
- **Tradeoff:** one major version behind until Next.js catches up.
- **Who:** Claude Code's suggestion, accepted with the plan

### 3. Use ESLint 9, not the latest 10
- **Status:** made by Claude Code while building; not in the plan Travis approved
- **Context:** the React plugin inside the Next.js config lists support only up to ESLint 9.
- **Options:** ESLint 10 outside the supported range, or 9.
- **Why:** same reason as TypeScript: stay on a supported combination.
- **Tradeoff:** one major version behind, and npm already marks ESLint 9 as deprecated. Upgrade when the Next.js config supports 10.
- **Who:** Claude Code

### 4. Use pnpm
- **Status:** decided
- **Context:** the project needed one package manager, for local work and CI.
- **Options:** npm was the other tool installed. The two were not compared in detail.
- **Why:** Travis already had pnpm installed.
- **Tradeoff:** anyone cloning the repo needs pnpm too.
- **Who:** Claude Code's suggestion, accepted with the plan

### 5. Use the `pg` driver for Postgres
- **Status:** decided
- **Context:** Drizzle needs a driver, and the stack table did not name one.
- **Options:** `pg`, or Neon's own serverless driver.
- **Why:** `pg` works the same with Neon and with a plain Postgres in CI. It also supports the transactions that item holds need in milestone 5.
- **Tradeoff:** it keeps a pool of open connections, so the app should use Neon's pooled connection string.
- **Who:** Claude Code's suggestion, accepted with the plan

### 6. Run tests in GitHub Actions with a temporary Postgres
- **Status:** decided
- **Context:** the repo is public, and tests must run on every push.
- **Options:** a Neon branch for CI, or a throwaway Postgres container.
- **Why:** the container needs no secret keys.
- **Tradeoff:** CI tests plain Postgres, not Neon itself.
- **Who:** Claude Code's suggestion, accepted with the plan

### 7. Use two Neon branches
- **Status:** decided and set up. The development branch is named `dev`
- **Context:** local work and previews should not touch production data.
- **Options:** one shared database, two branches, or one branch per preview. Only the two-branch option was put to Travis.
- **Why:** it protects production with little setup.
- **Tradeoff:** local work and previews share data and can affect each other.
- **Who:** Claude Code's suggestion, accepted with the plan

### 8. Push milestone 0 to `main`, then use pull requests
- **Status:** decided
- **Context:** the repo was empty.
- **Why:** there was nothing to compare a pull request with. Later milestones get a branch and a pull request each.
- **Tradeoff:** milestone 0 has no pull request to review.
- **Who:** Claude Code's suggestion, accepted with the plan

### 9. Use SSH for GitHub
- **Status:** decided
- **Context:** the repo was set to HTTPS, and Travis's GitHub login had expired.
- **Options:** HTTPS (Claude Code's advice at the time) or SSH.
- **Why:** Travis prefers SSH. His key already worked.
- **Tradeoff:** none noted.
- **Who:** Travis's choice, over Claude Code's advice

### 10. Keep the proposed folder layout, and create folders only when needed
- **Status:** decided
- **Context:** `CLAUDE.md` asked for the layout to be confirmed in milestone 0.
- **Why:** it matches the one-folder-per-feature rule, and empty folders add clutter.
- **Tradeoff:** the repo does not show the full structure yet.
- **Who:** the layout was already in Travis's starter files. Creating folders as needed was Claude Code's suggestion, accepted with the plan

## Changes to the product docs

Claude Code found these gaps while reading the docs. Travis approved updating them. None are built yet.

| Gap | Change | Why | Built in |
| --- | --- | --- | --- |
| User had a password field | Removed it. Better Auth keeps passwords in its own table | The sign-in library already does this | Milestone 2 |
| A hold recorded when it ends, but not who has it | Added `reserved_by` to Listing | Only that buyer should be able to pay or extend | Milestone 5 |
| No rule for a payment that finishes after a hold runs out | Complete the order if the item is still free, otherwise refund automatically | Two buyers must not end up with one item | Milestone 5 |
| Order had only a payment ID | Added transfer and refund IDs | Paying the seller and refunding the buyer are separate Stripe records | Milestones 6 and 7 |

## Current state

**Milestone 0 has met its goal:** "a blank page is live and tests run on every push". One settings check is left, listed under "Not checked".

**Done**
- The public repo is at https://github.com/travisjhuss/stillgood, with six commits on `main`.
- The starter files moved from `stillgood-starter/` to the repo root, so Claude Code loads `CLAUDE.md` automatically.
- A blank home page builds with Next.js 16, React 19 and Tailwind 4.
- Drizzle connects to Postgres, and the migration command works. There are no tables yet, only an empty first migration.
- GitHub Actions runs on every push. The first run passed: https://github.com/travisjhuss/stillgood/actions/runs/52762944457
- The page is live at https://stillgood-bice.vercel.app. Vercel is connected to the GitHub repo.
- Travis set up Neon, and confirmed that local work uses the `dev` branch.

**Checked**
- Lint, type check and build pass.
- 5 unit and database tests pass.
- 6 browser tests pass: three checks at both 320px and 1280px, including an axe accessibility scan.
- The database tests pass on a temporary local Postgres, in CI and on the Neon `dev` branch.

**Not checked**
- `DATABASE_URL` is set in Vercel for both Production and Preview, but nobody has confirmed that Preview points to `dev` and Production to the production branch. The app does not use the database yet, so nothing depends on it until milestone 2.

**Problems along the way**
- The starter files were one folder too deep, so the first read of the docs failed.
- Apple's command line tools were broken, which broke the default `git`. Reinstalling them fixed it. Until then, commits used an older copy of git.
- Slow downloads held up the setup.

## Open questions

- Should local tests get their own database? They use the one in `.env.local`, the shared Neon `dev` branch. This matters once tests write data, in milestone 2.
- Stillgood's trademark and domain are still unchecked (from the build plan).

**Next:** milestone 1, design basics.
