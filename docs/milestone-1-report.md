# Stillgood milestone 1: decision report

For the Claude agent that keeps Travis's decision log. Written December 30, 2026 by Claude Code, which built this milestone.

How to read "Who": Claude Code sent Travis a plan with a table of five conflicts and five numbered questions, each with a suggested answer. Travis wrote "i agree with your choices for the conflicts", answered each question, and said "go ahead". So he approved those one by one, but did not give his own reasons. Choices marked "made while building" were not put to him first. Check with him before writing an interview line that says he weighed the options.

## Decisions for milestone 1

### 1. Write the components by hand, with no new library
- **Status:** decided
- **Context:** the milestone needed a header, buttons, fields and messages.
- **Options:** only the handwritten option was put to Travis. Component libraries were not compared.
- **Why:** native HTML controls cover these needs, and Travis can explain every line.
- **Tradeoff:** the project maintains the components itself.
- **Who:** Claude Code's suggestion, accepted with the plan

### 2. Remove Tailwind's default colors
- **Status:** decided. Removing the default text sizes, shadows and corner radii too was made while building
- **Context:** the guidelines set a small, fixed palette.
- **Options:** add Stillgood's colors beside Tailwind's, or replace them.
- **Why:** nobody can use an off-palette color by accident.
- **Tradeoff:** any new value has to be added to `src/styles/theme.css` first.
- **Who:** Claude Code's suggestion, accepted with the plan

### 3. Load Jost through Next.js
- **Status:** decided
- **Context:** the wireframes load Jost from Google's servers.
- **Options:** link to Google Fonts, or use the font tool built into Next.js.
- **Why:** the font is served from Stillgood's own site, so visitors' browsers never contact Google.
- **Tradeoff:** the build downloads the font, so it needs a connection.
- **Who:** Claude Code's suggestion, accepted with the plan

### 4. Settle where the wireframes and guidelines differ
- **Status:** decided
- **Why:** one value each keeps the components consistent.
- **Who:** Claude Code's suggestions. Travis agreed to all five

| Conflict | Choice |
| --- | --- |
| Outline buttons 1px in the wireframes, 2px in the guidelines | 2px |
| Section lines 2px on phone, 1px on desktop | 2px |
| Buttons 48px or 52px tall | At least 52px |
| Violet `#7E6BB5` or `#7C6BB5` | `#7E6BB5`, as in the guidelines |
| The declined-card message had its own style | Use the standard error style |

### 5. Use medium weight for titles
- **Status:** decided
- **Context:** the guidelines said "large bold capitals", but the wireframes use weight 500.
- **Options:** bold, or medium as drawn.
- **Why:** it follows the wireframes. The guidelines were updated to match.
- **Tradeoff:** none noted.
- **Who:** Claude Code's suggestion. Travis answered "follow the wireframes"

### 6. Limit where some colors are used
- **Status:** decided
- **Context:** contrast was measured for each color.
- **Why:** bright teal on white is about 3:1, and magenta on pink is also about 3:1. Text needs 4.5:1.
- **Choice:** bright teal is decoration only, and text on pink is black.
- **Tradeoff:** fewer color combinations.
- **Who:** the guidelines already kept bright teal for decoration. Claude Code added the pink rule, accepted with the plan

### 7. Keep a public sample page at `/design`
- **Status:** decided
- **Context:** the milestone needed a sample page to check against the wireframes.
- **Options:** keep it public, or remove or hide it later.
- **Why:** it is useful to show in interviews. It is kept out of search engines and sends nothing.
- **Tradeoff:** one more page to keep up to date.
- **Who:** Claude Code's suggestion, agreed by Travis

### 8. Point header links to their final addresses now
- **Status:** decided
- **Context:** the header links to Stores, Sell and Sign in, which do not exist yet.
- **Why:** the links will not need to change later. A simple "page not found" screen covers them until then.
- **Tradeoff:** the live site has three links that lead to that screen.
- **Who:** Claude Code's suggestion, agreed by Travis

### 9. Make links and buttons separate components
- **Status:** made by Claude Code while building
- **Context:** both look the same in the wireframes.
- **Why:** a link goes somewhere and a button does something. Screen readers announce them differently.
- **Tradeoff:** two components share one set of styles.
- **Who:** Claude Code

### 10. Link each form error to its field
- **Status:** the error list was in the plan. How it works was decided while building
- **Why:** a plain link moves keyboard focus to the field without any JavaScript.
- **Tradeoff:** each field needs its own id, written by hand.
- **Who:** Claude Code

## Changes to the project docs

| File | Change |
| --- | --- |
| Visual guidelines | Titles are medium weight (500) |
| Build plan | Added the phone navigation and Stores page questions, and noted the "page not found" screen |
| README | Status is now milestone 1, with a pointer to `/design` |

## Current state

**Milestone 1 has met its goal:** "a sample page matches the wireframes and passes axe".

**Done**
- Pull request 1 was merged into `main` by Travis on December 30, 2026, with six commits: https://github.com/travisjhuss/stillgood/pull/1
- The sample page is live: https://stillgood-bice.vercel.app/design

**Checked**
- Lint, type check and build pass.
- 5 unit and database tests pass.
- 28 browser tests pass: 14 checks, each at 320px and 1280px. They cover axe, sideways scrolling, 44px touch targets, the skip link, focus rings and error links.
- GitHub's checks passed on the pull request, and on `main` after the merge.
- Claude Code compared the page with the checkout wireframes by eye.

**Not checked**
- No screen reader pass.
- No browser other than Chromium.

**Problems along the way**
- Next.js preloaded the header links to pages that do not exist, which logged 404 errors in the browser. Preloading is off for those links until the pages are built.
- On phones, "Sell" did not line up with the right edge as drawn. Fixed before the pull request.

## Open questions

- How do phone users reach Sign in and Stores? The phone header has no link to either, as drawn (milestone 2).
- What does the Stores link show? No store list is drawn (milestone 3).
- From milestone 0: should local tests get their own database? This matters once tests write data, in milestone 2.
- From the build plan: Stillgood's trademark and domain are still unchecked.

**Next:** milestone 2, accounts and store setup. It also needs an email service to be chosen.
