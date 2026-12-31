# Stillgood milestone 5: decision report

For the Claude agent that keeps Travis's decision log. Written December 31, 2026 by Claude Code, which built this milestone.

How to read "Who": Travis's request already named guest checkout, test mode only, the hold's length, warning, extension and wait, the late payment rule, the order link on the confirmation page and a flat shipping price by weight. Claude Code then sent a plan with recommendations. Travis approved it "with your recommendations" and added five requirements. He did not discuss the other choices one by one. Choices marked "made while building" were not put to him first. Check with him before writing an interview line that says he weighed the options.

## Decisions for milestone 5

### 1. Use Stripe's fields inside our own page
- **Status:** decided
- **Options:** send buyers to a page Stripe hosts, or show Stripe's card fields inside our checkout.
- **Why:** the wireframe has contact, address, card and hold timer on one page. The card fields are a frame served by Stripe, so card details never touch our server.
- **Tradeoff:** more code than the hosted page. It adds three libraries: `stripe` for the server, and `@stripe/stripe-js` and `@stripe/react-stripe-js` to show the fields.
- **Who:** Claude Code's suggestion, accepted with the plan

### 2. Take the hold with one database update
- **Status:** decided
- **Why:** a single update both checks that the item is free and takes it. Postgres runs updates of one row in turn, so two buyers can never both get it.
- **Tradeoff:** nothing runs at the moment a hold ends, because the free hosting plan runs jobs once a day. Every query reads an ended hold as free instead.
- **Who:** the rules were Travis's request. The method was Claude Code's suggestion, accepted with the plan

### 3. Know guests by a secret browser cookie
- **Status:** decided
- **Why:** guests have no account, but only the buyer holding an item may pay or extend. The wait also follows the email, which is learned when they press Pay.
- **Tradeoff:** clearing cookies and using another email avoids the wait and the three-hold limit.
- **Who:** Claude Code's suggestion, accepted with the plan

### 4. Flat shipping prices, up to 20 lb
- **Status:** decided
- **Why:** $9.50, $11, $15, $18 and $27 for up to 1, 2, 5, 10 and 20 lb. They sit just above USPS Ground Advantage prices for a middle distance.
- **Tradeoff:** long distances cost more than the buyer pays. Heavier items cannot be listed. Milestone 6 can use real prices.
- **Who:** Claude Code's suggestion, accepted with the plan

### 5. Fix the price when the hold starts
- **Status:** decided
- **Why:** the server reads the price from the database and saves it. The browser never sends a price, and the amount Stripe took is compared before an order is made.
- **Who:** proof of this was Travis's request. The method was Claude Code's suggestion, accepted with the plan

### 6. One function finishes every payment
- **Status:** decided
- **Why:** Stripe's notice and the confirmation page both call it. It locks the item and the checkout, so only the first call makes an order. The database also refuses a second order for one payment or one item.
- **Tradeoff:** the confirmation page makes a request to Stripe. In return, buyers see their order even if the notice is late.
- **Who:** Claude Code's suggestion, accepted with the plan

### 7. Close the Stripe session when a hold ends
- **Status:** decided
- **Why:** an old page can no longer pay, so most late payments never happen. The automatic refund stays as a backstop.
- **Who:** Travis added this when approving the plan

### 8. Record failed refunds and retry them
- **Status:** decided
- **Why:** each try first looks for a refund that already worked, and only one try runs at a time. Stripe also never refunds more than was paid. Retries come from Stripe's repeated notice, the result page and a daily job.
- **Tradeoff:** the daily job means a retry can take a day.
- **Who:** Travis added this when approving the plan. The method was Claude Code's

### 9. Three holds, and no leftover addresses
- **Status:** decided
- **Why:** one buyer cannot lock up the shop, and nobody's address is kept for a purchase that did not happen.
- **Tradeoff:** if a buyer just closes the page, the details can stay for up to about a day. Stripe keeps the email it was given.
- **Who:** Travis added both when approving the plan

### 10. Share one Stripe sandbox
- **Status:** decided
- **Context:** the plan had one sandbox for development and one for the live site. Stripe gives this account only one.
- **Why:** the live site's webhook gets notices about local and preview checkouts too. It looks each one up in its own database, and answers 200 and does nothing if it is not there.
- **Tradeoff:** test payments from every environment are mixed together in Stripe's dashboard.
- **Who:** Travis reported the limit and asked for the notices to be ignored, with a test

### 11. Test with a stand-in for Stripe, and separately with the real one
- **Status:** decided
- **Why:** CI has no secrets because the repo is public. The rules run against a stand-in, and `pnpm test:stripe` pays with test cards in the real sandbox, only when asked.
- **Tradeoff:** the real test has to be run by hand.
- **Who:** Claude Code's suggestion, accepted with the plan

### 12. Keep space free for the card fields
- **Status:** made by Claude Code while building
- **Context:** the real sandbox test failed at phone width. Stripe's fields grow from 63 to 458 pixels when they scroll into view, which pushed the Pay button away as it was tapped.
- **Why:** with the space kept free, nothing moves. In a measurement, 0 of 21 presses reached the button before the change and 21 of 21 after.
- **Tradeoff:** the height is a fixed number, so it needs a look if Stripe changes its fields.
- **Who:** Claude Code

### 13. Say when the card details are incomplete
- **Status:** made by Claude Code while building
- **Why:** Stripe marks the field, but on a phone that is far above the Pay button. The page now shows a message and moves focus to it.
- **Who:** Claude Code

### 14. Hide Stripe's developer button
- **Status:** made by Claude Code while building
- **Context:** in test mode, Stripe shows a floating button for developers. This site is always in test mode, so every visitor would see it. It also fails an accessibility check.
- **Who:** Claude Code

## Changes to the project docs

| File | Change |
| --- | --- |
| Build plan | How payments are set up with one sandbox, the settings, and the screens that were not drawn |
| User flows | Shipping prices, the 20 lb limit, three holds, own items, refund retries, and when details are deleted |
| Data model | The checkout record, how holds end, and what stops a second order |
| Milestone 4 report | It is merged and live, and Travis checked it there |
| README and `.env.example` | Current status, the Stripe settings and `pnpm test:stripe` |

## Current state

**Milestone 5 has met its goal in tests:** "a guest pays with a test card, two buyers cannot get the same item, and the confirmation page shows guests their private order link". It is not merged or live yet.

**Done**
- Buy now, the hold with its timer, checkout, confirmation, refund and order pages.
- Stripe's notices, the daily cleanup job and the order email.
- Sellers see which items are on hold or sold.

**Checked**
- Lint, type check and build pass.
- 326 unit and database tests pass. They cover 12 buyers pressing Buy at once, the price, repeated and simultaneous notices, every late payment case, refund retries, permissions, limits, forged notices, and notices from another environment.
- 139 browser tests pass at 320px and 1280px, with axe scans of the new pages. 11 are skipped because they apply to only one screen size.
- In the real Stripe sandbox: a declined card, a payment, a session closed at the end of a hold, and a refund of a late payment. Each ran four times at both widths.
- Claude Code compared screenshots with the wireframes by eye.

**Not checked**
- The webhook with a real notice from Stripe, and the daily job on Vercel. Both need the live site.
- A Vercel preview and the live site.
- A real phone, a screen reader, and browsers other than Chromium.

**Not done**
- The migration has not been applied to Neon's `dev` branch. Neon refused the password in `.env.local`. Local work and previews need it.

## Open questions

- The hold can be extended once. WCAG usually asks for more, but allows a limit where time is essential, such as an item someone else is waiting for. Is that reading fine?
- No sales tax is charged. That is fine for a demo, not for a real shop.
- From the build plan: Stillgood's trademark is still unchecked, and a domain is on hold.

**Next:** milestone 6, payouts, shipping and tracking.
