# Stillgood milestone 2: decision report

For the Claude agent that keeps Travis's decision log. Written December 30, 2026 by Claude Code, which built this milestone.

How to read "Who": Travis asked for the phone menu, a one-inbox email setup and a separate test database himself. Claude Code then sent a plan with a recommendation for each choice and three questions. Travis answered "yes" to all three and later said "go ahead". He did not discuss the other choices one by one. Choices marked "made while building" were not put to him first. Check with him before writing an interview line that says he weighed the options.

## Decisions for milestone 2

### 1. Send email with Resend, to one inbox for now
- **Status:** decided
- **Context:** Stillgood has no domain, and email services normally need one.
- **Options:** Resend, Postmark or Amazon SES. Before approval, Postmark sends only to domains you own. SES needs an AWS account and more setup.
- **Why:** Resend's shared test address can send to the account owner's own inbox without a domain. The free plan allows 100 emails a day.
- **Tradeoff:** only one inbox gets email, so only that person can sign up. The server refuses other addresses before saving an account. Versions with a tag, such as `name+seller2@`, are allowed, so one person can test several accounts.
- **Who:** Travis asked for a one-inbox setup. Resend was Claude Code's suggestion, accepted with the plan

### 2. Use Better Auth, with its username plugin
- **Status:** decided. Better Auth was already in the stack
- **Context:** the user flows need an email, password and username.
- **Options:** the plugin, or a username field written by hand.
- **Why:** the plugin treats `Travis` and `travis` as the same name.
- **Tradeoff:** it also adds features Stillgood does not offer, such as signing in by username. Those are switched off.
- **Who:** Claude Code's suggestion, accepted with the plan

### 3. Confirm the email before store setup
- **Status:** decided
- **Context:** the user flow put this before the store, but the wireframe asked for it only before publishing.
- **Why:** it matches the milestone goal. It also lets sign-up answer the same way whether or not an email has an account.
- **Tradeoff:** a new seller has to leave the site for their inbox before they can continue.
- **Who:** Claude Code's suggestion. Travis answered "yes before store setup"

### 4. Use a separate local database for tests
- **Status:** decided
- **Context:** tests now write data, and `dev` is shared with previews.
- **Options:** a local Postgres, or a third Neon branch.
- **Why:** it is fast, free and works offline. Tests delete every row, so they refuse to run unless the database name ends in `_test`.
- **Tradeoff:** local tests run on Postgres 13, while GitHub's run on 17. Neither is Neon itself.
- **Who:** Travis asked for a separate database. The local one was Claude Code's suggestion, accepted with the plan

### 5. Let Vercel run migrations before production builds
- **Status:** decided
- **Context:** a migration is a numbered file that changes the database's structure. The live database needs them before new code runs.
- **Why:** if a migration fails, the deploy stops and the old site stays up. Previews never run them, so an unmerged branch cannot change production.
- **Tradeoff:** the old site runs briefly on the new structure, so changes must add first and remove later. `dev` is updated by hand.
- **Who:** Claude Code's suggestion, accepted with the plan

### 6. Build the phone menu with the browser's own dialog
- **Status:** decided
- **Context:** the phone header had no way to reach Stores, Sign in or Help.
- **Options:** the native `<dialog>` element, or handwritten focus code.
- **Why:** the browser blocks the page behind it, closes it with Escape and returns focus to the button.
- **Tradeoff:** Tab can still reach the browser's own toolbar, but never the page behind.
- **Who:** the menu and its behavior were Travis's request. The native dialog was Claude Code's suggestion, accepted with the plan

### 7. Check forms with Zod
- **Status:** decided
- **Context:** the browser and the server both need to check what people type.
- **Why:** each rule is written once and used in both places.
- **Tradeoff:** one more library, and the browser downloads it on pages with forms.
- **Who:** Claude Code's suggestion, accepted with the plan

### 8. Add a simple public store page now
- **Status:** decided
- **Context:** without it, a new store has nothing to click.
- **Why:** it uses the "Racks are empty" wireframe, without Follow or reviews.
- **Tradeoff:** it uses the marketplace style until themes arrive in milestone 4.
- **Who:** Claude Code's suggestion. Travis answered "yes"

### 9. Accept US addresses only
- **Status:** decided. An optional apartment or unit field was added
- **Why:** the wireframe has State and ZIP code fields.
- **Tradeoff:** sellers outside the US cannot open a store.
- **Who:** Claude Code's suggestion. Travis answered "yes"

### 10. Let the database refuse duplicate stores
- **Status:** made by Claude Code while building
- **Context:** each account gets one store, and names and web addresses must be unique.
- **Options:** look for a duplicate before saving, or let the database refuse it.
- **Why:** two requests at the same moment could both pass a check made beforehand.
- **Tradeoff:** the code has to turn database errors into messages people understand.
- **Who:** Claude Code

### 11. Send account forms straight to Better Auth
- **Status:** made by Claude Code while building
- **Context:** Better Auth limits repeated tries, but only for requests to its own web addresses.
- **Options:** the browser calls Better Auth, or a server action does.
- **Why:** the second option would have skipped the limits. Store forms do use server actions.
- **Tradeoff:** the project has two ways of sending forms.
- **Who:** Claude Code

## Changes to the project docs

| File | Change |
| --- | --- |
| Build plan | Resend and Zod in the stack, how migrations and the test database work, and the screens that were not drawn |
| User flows | When the email is verified, what cannot change later, and US addresses |
| Data model | The ship-from address fields, and which fields wait for later milestones |
| README | Local emails, and how to run the tests |

## Current state

**Milestone 2 has met its goal:** "a seller can sign up, verify email and create a store".

**Done**
- Sign up, confirm email, sign in, sign out and reset a password.
- Create a store, edit it and see its public page.
- The phone menu, matching the wireframe.
- The new tables are on the Neon `dev` branch. Production gets them when the pull request is merged.

**Checked**
- Lint, type check and build pass.
- 71 unit and database tests pass. They cover each permission rule in the plan.
- 72 browser tests pass, across 320px and 1280px. They cover the full sign-up flow, the menu and axe scans.
- Travis signed up on the Vercel preview with a real email sent through Resend, and reported that it worked.
- A failed migration stops the Vercel build command before the site is built.
- Claude Code compared phone and desktop screenshots with the wireframes by eye.

**Not checked**
- Travis said the Vercel settings "should be correct", but the production database addresses were not confirmed one by one.
- No screen reader pass, and no browser other than Chromium.

**Problems along the way**
- A test showed that a sign-up request could set a display name different from the username, and so pose as someone else. The server now always uses the username.
- At 320px, the Menu button touched the Stillgood name. The letters are now closer together on the narrowest phones.

## Open questions

- The store form shows the web address while typing, but says whether it is taken only after sending. The wireframe shows "available" right away. Add this later?
- What does the Stores link show? No store list is drawn (milestone 3).
- Which image storage service should photos and logos use? (milestone 3)
- From the build plan: Stillgood's trademark and domain are still unchecked. A domain is also needed before anyone else can sign up.

**Next:** milestone 3, listing and browsing.
