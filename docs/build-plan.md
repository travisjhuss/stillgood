# Stillgood build plan

Dec 28, 2026 · @Travis

## How to use this with Claude Code

This plan is a reference, not a single prompt. Build one milestone at a time and check it works before starting the next.

1. Copy this plan into the repo as `docs/build-plan.md`, with the user flows and data model beside it.
2. Put the short rules below into `CLAUDE.md`, which Claude Code reads at the start of each session.
3. Start each milestone in a fresh session, and ask for a plan before any code.
4. Read the changes yourself and ask why. You need to be able to explain them in an interview.

A starting prompt for any milestone:

> Read docs/build-plan.md, docs/user-flows.md and docs/data-model.md. We are on milestone \[number\]. Propose a plan, list anything unclear, and wait for my OK before writing code.

## What version 1 includes

- **Sellers:** sign up, set up a store, style it, list items, feature up to three of them, connect payouts, ship with a QR code.
- **Buyers:** browse, search and filter, check out as a guest, hold an item, track an order, report a problem, review.
- **Admin:** decide problem reports, handle flags, block an email.
- **Store presets:** Western, Desert, Y2K, Goth and Grunge, plus the seller’s own colors and a font from a set list.
- **Payments:** Stripe test mode only.

**Fast follows:** 70s, 80s, 90s and Sweetheart presets, and store logos (upload one or choose one).

**Not in version 1:** offers, returns for fit or change of mind, cross-listing, font uploads.

## Stack

Accepted December 28. Tool versions, the Postgres driver and the CI service were added December 30.

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js and TypeScript | One codebase for pages and server, and a strong front-end story |
| Runtime and tools | Node 24, pnpm, TypeScript 6.0 | Node 24 is a long-term support release. Next.js’s ESLint config does not support TypeScript 7 yet |
| Styling | Tailwind with CSS variables | Store themes become a set of variable values |
| Database | Postgres on Neon, with Drizzle | Matches the data model, and the queries stay close to SQL |
| Database driver | `pg` | Works the same with Neon and a plain Postgres, and supports the transactions holds need |
| Sign-in | Better Auth | Recommended for new projects by the Auth.js team |
| Images | Vercel Blob, with a separate store for previews and local work | Neon holds the database only. Blob is built into the hosting already in use |
| Payments | Stripe Connect, separate charges and transfers | Holds money until delivery |
| Shipping | Shippo or EasyPost, chosen at milestone 6 | QR codes for the post office |
| Email | Resend | Verification, receipts, order links. Without a domain it can still send to one inbox |
| Form checks | Zod | One set of rules for the browser and the server |
| Hosting | Vercel | Simple deploys and previews |
| Tests | Vitest, Playwright and axe | Logic, main flows and accessibility |
| CI | GitHub Actions with a temporary Postgres | Runs on every push, with no secrets in the public repo |

Vercel’s free Hobby plan is for non-commercial use and runs scheduled jobs once a day at most. That is fine for a demo. So check hold and review expiry when the page or record is read, and use a daily job for payout release and missed ship dates. Running it for real would mean a paid plan.

**Databases:** two Neon branches, one for production and one shared by local work and Vercel previews. Tests use a separate local database.

**Migrations:** Vercel applies them just before each production build. Previews never do, so `dev` is updated by hand with `pnpm db:migrate`. Because the old version runs until the new one is ready, add columns first and remove old ones in a later release.

**Pushing:** milestone 0 goes straight to `main`. After that, each milestone gets a branch and a pull request.

## Milestones

Each one ends with something deployed that you can click through.

| # | Milestone | Done when |
| --- | --- | --- |
| 0 | Setup: public GitHub repo, Neon database, deploy, automated tests | A blank page is live and tests run on every push |
| 1 | Design basics: colors, type, header, buttons, fields, messages | A sample page matches the wireframes and passes axe |
| 2 | Accounts and store setup | A seller can sign up, verify email and create a store |
| 3 | Listing and browsing | A seller publishes an item and a visitor can find it |
| 4 | Store themes | All five presets and custom colors work with readable text, and featured items show at the top of the store |
| 5 | Checkout and hold | A guest pays with a test card, two buyers cannot get the same item, and the confirmation page shows guests their private order link |
| 6 | Payouts, shipping and tracking | A seller connects Stripe and gets a QR code, and the order updates |
| 7 | Release, problems and admin | Money is released or refunded in every case in the user flows |
| 8 | Reviews, follows, flags and blocked emails | Reviews stay hidden until both submit or 7 days pass |
| 9 | Finish: empty and error states, demo data, a “Try the demo” button, manual accessibility pass, README | A stranger can try it without help |

Themes come early, at milestone 4, so you have something worth showing before payments are built. Sellers need payouts connected to publish, so until milestone 6 a test-only switch treats stores as connected. It is a server setting, `TEST_PAYOUTS_CONNECTED`, that no page or request can read or change. Milestone 6 deletes it.

**No domain for now:** email reaches one inbox, so visitors cannot make their own accounts or get order emails.

- Milestone 5: show guests their order link on the confirmation page, as well as emailing it.
- Milestone 9: “Try the demo” signs visitors in to a sample store with items in it. Visitors share that account, so limit its uploads and reset its data regularly. Going over Vercel Blob’s free limits locks it for 30 days.

### Milestone 5: how payments are set up

**One Stripe sandbox:** Stripe gives this account one sandbox, so local work, previews and the live site all use the same test keys. Each still has its own checkouts in its own database (local work and previews share `dev`).

- **Notices:** the only webhook points at the live site. It therefore also gets `checkout.session.completed` and `refund.failed` for checkouts made locally or on a preview. It looks for the session or refund in its own database. If it is not there, it answers 200 and does nothing: no refund and no order. A test covers this.
- **Local work and previews** get no notices. The confirmation page asks Stripe for the result instead, so orders still work there. The daily job runs only on the live site.
- **Test keys only:** the build stops if it finds a live key.

**After a hold ends:** the Stripe session is expired, so an old page cannot pay. If a payment still gets through and the item is gone, it is refunded. A failed refund is recorded and retried.

**Settings:** `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` everywhere, plus `STRIPE_WEBHOOK_SECRET` and `CRON_SECRET` in Production only.

## Rules for every milestone

These go in `CLAUDE.md`.

- Meet WCAG 2.2 AA: keyboard use, visible focus, labels, contrast, 44px touch targets, reduced motion, no meaning by color alone.
- Design for phones first and make every page responsive up to desktop. Check at 320px and 1280px wide.
- Store money in whole cents. Never store card or bank details.
- Check permissions on the server for every action.
- Keep secret keys out of the repo. Use Stripe test keys only.
- Write a test for each rule about money, holds or permissions.
- Make small commits, and explain any new library before adding it.
- Follow the visual guidelines. The art deco rules apply to the marketplace, not to seller stores.
- Put each file in the folder for its role and feature, with clear names. Never use a catch-all folder.
- Reuse what exists first. Make a component or function reusable when it repeats or has its own job.
- Comment the why, and give exported functions and components a short doc comment.

## Gaps and open choices

**Screens**

- Admin, sign-in, password reset and contact support are now in the wireframes. Desktop layouts are drawn for browse, item, store, checkout and seller sales. Tablet widths are not drawn.
- Support messages need somewhere to go. Proposed: email them to you (milestone 7).
- Not drawn: restoring a removed listing (milestone 8).
- Milestone 2 added the phone menu. Its Help link leads to “page not found” until milestone 7. The desktop header has no Help link yet.
- Milestone 2 added screens that were not drawn: check your email after sign-up, confirmation link expired, sign in after confirming, the seller’s store page and edit store details.
- Milestone 3 added screens that were not drawn: the filter panel, listing preview, the seller’s drafts and the “Are you sure?” step.
- Milestone 4 left out the store logo, which is now a fast follow. The Follow button and ratings on the store drawings come with milestone 8.
- Milestone 5 added screens that were not drawn: the wait before holding again, too many holds, your own item, refunds, a payment still being confirmed, and a wrong order link.
- Milestone 4 added screens that were not drawn: featuring items from the seller’s list, and a plain black and white store for sellers who have not picked a style.
- The page not found screen was not drawn. Milestone 1 added a simple one.

**Still open**

- Stillgood’s trademark and domain are unchecked. Until there is a domain, only one inbox can get email, so only test accounts can sign up.
