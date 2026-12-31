# Stillgood milestone 4: decision report

For the Claude agent that keeps Travis's decision log. Written December 31, 2026 by Claude Code, which built this milestone.

How to read "Who": Travis's request already named the five presets, a primary and optional accent color, a font from a set list, automatic header text color, and how featured items behave. Claude Code then sent a plan with a recommendation for each choice and six questions. Travis agreed to the first five, asked for logos to be recorded as a fast follow, and confirmed he had published an item on the live site. He did not discuss the other choices one by one. Choices marked "made while building" were not put to him first. Check with him before writing an interview line that says he weighed the options.

## Decisions for milestone 4

### 1. Offer three palettes and three name fonts for each preset
- **Status:** decided
- **Context:** the visual guidelines ask for them, and the `Theme` wireframe has the exact values. The request for this milestone did not mention them.
- **Why:** two Western stores can look different, and the values were already designed.
- **Tradeoff:** 15 palettes and 22 fonts to keep working. Tests check the contrast of every one.
- **Who:** Claude Code's suggestion. Travis answered "yes"

### 2. Leave logos for later
- **Status:** decided. A fast follow
- **Context:** the docs mention a logo, but the themed store drawings do not show one.
- **Why:** it needs its own upload, storage and place in the header.
- **Tradeoff:** a store's name and style carry its identity until then.
- **Who:** Claude Code's suggestion. Travis agreed and asked for it in the build plan as a fast follow

### 3. Give stores their own header
- **Status:** decided
- **Options:** match the drawings, with "Back to Stillgood" and "Sign in" in the store's style, or keep the marketplace header above the store.
- **Why:** the store feels like the seller's own place, as drawn.
- **Tradeoff:** the Shop, Stores and Sell links are one step away. The marketplace pages moved into a route group, a folder that does not change web addresses, so that only they get the marketplace header.
- **Who:** Claude Code's suggestion. Travis answered "yes match"

### 4. Feature items with a button in the seller's list
- **Status:** decided
- **Context:** the wireframes do not show how a seller picks featured items.
- **Why:** one tap, where the items already are. A fourth is refused with a message.
- **Tradeoff:** new ones always go last, so changing the order means taking items off and adding them again.
- **Who:** Claude Code's suggestion. Travis answered "yes"

### 5. Show stores without a style in plain black and white
- **Status:** decided
- **Why:** older stores and sellers who skip the step still get a finished page, and it does not pretend they chose a preset.
- **Who:** Claude Code's suggestion. Travis answered "yes"

### 6. Pick header text by measuring contrast
- **Status:** decided
- **Context:** sellers can choose any primary color.
- **Why:** the app measures black and white against the color with the WCAG formula and uses the stronger one. One of them always passes 4.5:1. The page behind items is a 7% tint of the color, so black text stays readable there too.
- **Tradeoff:** sellers cannot choose the text color. Accents are used only for bands and frames, because many are too faint for text.
- **Who:** automatic header text was Travis's request. The method follows the wireframe and was accepted with the plan

### 7. Save a style as names, in one JSON value
- **Status:** decided
- **Options:** one JSON value, or a database column for each part.
- **Why:** it matches the data model. It holds "goth, bone, Pirata One" and not the colors, so improving a palette updates every store that uses it.
- **Tradeoff:** the database does not check the contents. The app checks them with Zod before saving and after reading.
- **Who:** Claude Code's suggestion, accepted with the plan

### 8. Let the database enforce the featured rules
- **Status:** decided
- **Why:** each featured item has a position from 1 to 3 that no other item in the store can share, and a sold or removed item cannot have one. Even two requests at the same moment cannot go over three.
- **Tradeoff:** milestone 5 must clear the position when an item sells, or the database will refuse the sale.
- **Who:** Claude Code's suggestion, accepted with the plan

### 9. Write the arrows and swipe without a library
- **Status:** decided
- **Options:** a carousel library, or about 150 lines of our own.
- **Why:** items swap at once with no sliding, so there is no motion to reduce. The arrows are normal buttons, and screen readers hear "2 of 3" and the item's name.
- **Tradeoff:** we test the swipe ourselves.
- **Who:** the behavior was Travis's request. The method was Claude Code's suggestion, accepted with the plan

### 10. Load store fonts with Next.js's font tool
- **Status:** decided
- **Why:** the fonts are served from our own site, so visitors' browsers do not contact Google. A browser downloads only the fonts a page uses.
- **Tradeoff:** 21 more fonts to fetch when building.
- **Who:** Claude Code's suggestion, accepted with the plan

### 11. Point shared components at the store's colors
- **Status:** made by Claude Code while building
- **Context:** shared parts such as the page links and focus rings use the marketplace's text and page colors, which would vanish on a dark store.
- **Why:** inside a store, those color names get the store's values. The parts work in every theme without knowing about themes, and nothing outside the store changes.
- **Tradeoff:** "ink" means the store's text color there, not black. A comment in `store-themes.css` explains it.
- **Who:** Claude Code

### 12. Let browser tests add stores straight to the test database
- **Status:** made by Claude Code while building
- **Why:** 18 styles are checked at two screen sizes. Creating each store through the forms would take far longer.
- **Tradeoff:** those tests skip the forms, so other tests still go through them. The test setup replaces the database address first, so these tests can never reach the real one.
- **Who:** Claude Code

### 13. Make the desktop featured section shorter and wider
- **Status:** decided
- **Context:** built as drawn, it had wide empty areas beside the photo and pushed the other items down the page.
- **Why:** the photo is now wider than it is tall. The name and price sit close to it, the arrows overlap its edges, and it hangs over the band into the items below. The next items show without scrolling at 1280 by 800.
- **Tradeoff:** it no longer matches the `DeskStore` drawings, and a wide frame crops tall photos. It keeps the top of the photo, where collars are, and the item page shows all of it.
- **Who:** Travis's feedback after trying the preview. He asked for a shorter section and a wider photo, and was open to overlap. The layout was Claude Code's

## Changes to the project docs

| File | Change |
| --- | --- |
| Build plan | Logos as a fast follow, and the screens that were not drawn |
| User flows | The style step can be skipped, logos come later, and how featured items are picked |
| Data model | How a style and a featured position are saved |
| Visual guidelines | Accents are decoration only, stores have their own header, and the desktop featured layout |
| Milestone 3 report | It is merged and live, and Travis published an item there |
| README | Current status |

## Current state

**Milestone 4 has met its goal in tests:** "all five presets and custom colors work with readable text, and featured items show at the top of the store". It is merged (pull request 7) and live.

**Done**
- Five presets with three palettes and three fonts each, and your own colors with 12 fonts.
- The "Style your store" page with a live preview, as step 3 of opening a store.
- Store pages in the seller's style, with up to three featured items at the top.
- The new columns are on Neon's `dev` branch and in production.

**Checked**
- Lint, type check and build pass.
- 231 unit and database tests pass. They cover the contrast of every palette and 4,096 custom colors, who can style a store or feature its items, and the three-item limit.
- 125 browser tests pass, across 320px and 1280px. Every palette and font has an axe scan. 11 are skipped because they apply to only one screen size.
- Travis tried the Vercel preview and said everything works. The new desktop featured layout came after that.
- After the merge, Travis saved a style and featured an item on the live site, and it worked.
- Claude Code compared screenshots of each preset with the wireframes by eye, on phone and desktop, and looked at long names at 320px, 768px and 1024px.

**Not checked**
- Real photos in the arched frames, and a swipe on a real phone. Tests swipe with a mouse.
- No screen reader pass, and no browser other than Chromium.

**Problems along the way**
- On tablets, the arched frames cut off too much of the featured photo, so it is now taller there.

## Open questions

- Goth and Desert frames have arched tops, as drawn, which hide the top corners of photos. The item page shows the whole photo. Is that fine with real photos?
- Follow and ratings are on the store drawings. They come with milestone 8.
- From milestone 3: is the list of required measurements right?
- From the build plan: Stillgood's trademark is still unchecked, and a domain is on hold.

**Next:** milestone 5, checkout and hold.
