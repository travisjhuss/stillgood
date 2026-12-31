# Stillgood milestone 3: decision report

For the Claude agent that keeps Travis's decision log. Written December 30, 2026 by Claude Code, which built this milestone.

How to read "Who": Travis's request already named Vercel Blob, shrinking photos, a required text description, one storage module, the Stores page, the test-only payouts switch and no live "available" check. Claude Code then sent a plan with a recommendation for each choice and five questions. Travis answered "Yes to all, start". He did not discuss the other choices one by one. Choices marked "made while building" were not put to him first. Check with him before writing an interview line that says he weighed the options.

## Decisions for milestone 3

### 1. Store photos in Vercel Blob, with two stores
- **Status:** decided
- **Context:** the database holds text and numbers only, so photos need their own storage.
- **Why:** Blob is part of the hosting already in use. One store serves the live site and the other serves previews and local work, so testing never touches live photos.
- **Tradeoff:** the free plan allows 1 GB and 2,000 uploads a month, and going over locks Blob for 30 days. Photos are public to anyone with their exact address, including a draft's.
- **Who:** Vercel Blob and one swappable module were Travis's request. Two stores were Claude Code's suggestion, accepted with the plan. Travis set up both

### 2. Shrink photos in the browser, without a library
- **Status:** decided
- **Options:** the browser's own drawing tools, an image library, or shrinking on the server.
- **Why:** less to upload and store. Redrawing the photo also removes hidden details such as where it was taken.
- **Tradeoff:** some browsers cannot open iPhone HEIC files, so those show an error.
- **Who:** shrinking was Travis's request. The method was Claude Code's suggestion, accepted with the plan

### 3. Send photos through our own server
- **Status:** decided
- **Options:** through our server, or straight from the browser to Blob.
- **Why:** one place checks the owner, size and file type, and only one file in the app talks to Blob.
- **Tradeoff:** slower than a direct upload, and limited to Vercel's 4.5 MB per request. Shrunk photos fit.
- **Who:** Claude Code's suggestion, accepted with the plan

### 4. Use a server setting as the payouts switch
- **Status:** decided. Temporary until milestone 6
- **Context:** sellers need payouts connected to publish, and Stripe comes later.
- **Why:** `TEST_PAYOUTS_CONNECTED` is off unless set on the server. No page or request can read or change it, and tests cover that.
- **Tradeoff:** it covers every store at once. That is safe only while sign-ups are limited to one inbox.
- **Who:** the switch, and that visitors cannot turn it on, were Travis's request. The method was Claude Code's suggestion, accepted with the plan

### 5. Search with Postgres
- **Status:** decided
- **Options:** Postgres's built-in text search, simple text matching, or a search service.
- **Why:** it needs nothing new, and "jackets" finds "jacket".
- **Tradeoff:** half-typed words do not match.
- **Who:** Claude Code's suggestion, accepted with the plan

### 6. Keep filters in the page address
- **Status:** decided
- **Why:** results can be shared, the Back button works, and search works before JavaScript loads.
- **Tradeoff:** longer addresses, and anyone can type nonsense there, so the server ignores what makes no sense.
- **Who:** Claude Code's suggestion, accepted with the plan

### 7. Work out the store of the week from the date
- **Status:** decided
- **Options:** count the weeks, or save the choice with a scheduled job.
- **Why:** nothing to run or store.
- **Tradeoff:** the pick can change midweek if a store joins or leaves the list.
- **Who:** Claude Code's suggestion, accepted with the plan

### 8. Settle where the wireframes disagreed or had gaps
- **Status:** decided
- **Choices:** an optional "Size on tag" field, seven categories, "Checkout is coming soon" instead of a dead Buy now button, and an "Are you sure?" step before removing an item.
- **Tradeoff:** removing takes two taps, not the one tap in the user flows.
- **Who:** Claude Code's suggestions. Travis answered "Yes to all"

### 9. Save a draft as soon as "List an item" is pressed
- **Status:** made by Claude Code while building
- **Context:** photos save as they are added, so they need a listing to belong to.
- **Why:** photos are never lost when the form has mistakes, and no photo is left without an owner.
- **Tradeoff:** leaving right away keeps a blank draft, which is used again next time.
- **Who:** Claude Code

### 10. Check ownership in one place and lock the listing
- **Status:** made by Claude Code while building
- **Context:** publishing, editing and changing photos can happen at the same moment.
- **Why:** every change goes through one function that checks the owner and makes requests take turns. The database also refuses a published item without its name, category, era, condition, price or weight.
- **Tradeoff:** two changes to one listing wait for each other, which nobody should notice.
- **Who:** Claude Code

### 11. Choose which measurements are required
- **Status:** made by Claude Code while building. Travis should check the list
- **Context:** the docs ask for measurements that fit the category, but list only examples.
- **Why:** some pieces lack a part, such as a vest without sleeves, so those are optional. Accessories need none.
- **Who:** Claude Code

### 12. Center forms on wide screens
- **Status:** decided
- **Context:** forms sat on the left with a large empty space beside them.
- **Why:** they now line up under the logo. The width is set once in the shared page component, so every form page matches. Titles stay left-aligned within the column, as the visual guidelines ask.
- **Tradeoff:** forms start in a different place than the full-width shop and item pages.
- **Who:** Travis's idea, after trying the preview. Claude Code applied it to every form and short page

## Changes to the project docs

| File | Change |
| --- | --- |
| Build plan | Vercel Blob, the payouts switch, "Try the demo" in milestone 9 and the guest order link in milestone 5 |
| User flows | Photo descriptions, size on tag, the removal step and measurement filters |
| Data model | The new listing and photo fields, and the search column |
| Wireframes | Travis's Stores pages and updated menu |
| README | Photo storage and the payouts switch |

## Current state

**Milestone 3 has met its goal in tests:** "a seller publishes an item and a visitor can find it". It is merged and live.

**Done**
- List, preview, publish, edit and remove items, and save or delete drafts.
- The shop, item pages, store pages and the list of stores.
- Pull request 6 is merged: https://github.com/travisjhuss/stillgood/pull/6
- The new tables are on Neon's `dev` branch and in production.

**Checked**
- Lint, type check and build pass.
- 154 unit and database tests pass. They cover the rules about money, publishing and permissions.
- 78 browser tests pass, across 320px and 1280px, with axe scans. 10 are skipped because they apply to only one screen size.
- A test file was saved to, read from and deleted from the preview photo store, from Travis's computer.
- Travis published an item on the Vercel preview, and on the live site after the merge.
- Claude Code compared phone and desktop screenshots with the wireframes by eye.

**Not checked**
- Real iPhone photos.
- No screen reader pass, and no browser other than Chromium.

**Problems along the way**
- The preview had no Publish button, because it was built before the payouts setting was added. A new build fixed it.
- Browser tests failed on GitHub's empty database, because the test runner waited for a home page that now needs tables. It now waits for a page that does not.
- Screenshots showed that the item photo had no height on phones, though every test passed. It is fixed, and a test now checks its size.
- After removing a photo, its description stayed for the next one. A test found this and it is fixed.
- Database tests shared one database while running at the same time, so one could empty it during another. They now take turns.

## Open questions

- Is the list of required measurements right? (decision 11)
- The shared demo login in milestone 9 needs an upload limit, because of Blob's free limits.
- Vercel's free plan makes 5,000 resized images a month. After that, new photos do not show until the next month.
- From the build plan: Stillgood's trademark is still unchecked, and a domain is on hold.

**Next:** milestone 4, store themes.

*Updated during milestone 4: the merge, production tables and live check.*
