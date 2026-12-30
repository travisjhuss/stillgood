# Stillgood

A vintage-only resale marketplace with themed seller stores. A portfolio project: Stripe runs in test mode only.

## Read first

- `docs/build-plan.md`: scope, stack and milestones
- `docs/user-flows.md`: seller and buyer flows, problem cases, rules
- `docs/data-model.md`: records and relationships
- `docs/visual-guidelines.md`: the marketplace style and what sellers can change
- `docs/wireframes/`: screen layouts

## How we work

- Build one milestone at a time. Propose a plan, list anything unclear, and wait for an OK before writing code.
- Milestone 0 goes to `main`. After that, use one branch and pull request per milestone.
- Make small commits, and explain any new library before adding it.
- Before finishing, run lint, type check and tests, and report anything that failed or was not run.
- List the files added or moved and why, and flag tradeoffs.
- After each milestone, write `docs/milestone-<number>-report.md` in the same format as the earlier reports.

## Code standards

- Put each file in the folder for its role and feature. Never use a catch-all folder.
- Name files, folders and symbols for what they are or do.
- Reuse what exists first. Make a component, function or hook reusable when it repeats or has its own job.
- Keep data fetching, business logic and presentation apart.
- Comment the why. Give exported functions and components a short doc comment. No commented-out code.
- Use named constants and shared theme tokens. Avoid `any`. Handle errors, loading and empty states.

## Product rules

- Meet WCAG 2.2 AA: keyboard use, visible focus, labels, contrast, 44px touch targets, reduced motion, no meaning by color alone.
- Design for phones first and make every page responsive. Check at 320px and 1280px.
- Store money in whole cents. Never store card or bank details.
- Check permissions on the server for every action.
- Write a test for each rule about money, holds or permissions.
- The art deco rules apply to the marketplace, not to seller stores.

## Security

The repo is public. Keep secrets in `.env.local`, commit only `.env.example`, and use Stripe test keys.

## Folder layout

Create a folder only when it has a file to hold.

```
src/
  app/            routes only, kept thin
  features/       one folder per feature (listings, stores, checkout, orders, reviews, admin),
                  each with its components, server actions, queries and tests
  components/ui/  shared building blocks (button, field, header)
  db/             Drizzle schema and migrations
  lib/            setup for outside services (auth, stripe, email)
  styles/         theme tokens and store presets
e2e/              Playwright tests
docs/             plan, flows, data model, wireframes
```
