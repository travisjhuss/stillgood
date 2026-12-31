# Vintage marketplace data model

The version 1 records behind the user flows: accounts, stores, listings and orders.

## Map

*Diagram: Vintage marketplace ERD (data model map · 11 records)*

Follow · user\_id PK FK · store\_id PK FK\
User · id PK · email UK · username UK · email\_verified · interests · shipping\_address\
Review · id PK · order\_id FK · author\_id FK · rating · comment · submitted\_at · shown\_at · author\_role\
Store · id PK · owner\_id FK UK · name UK · slug UK · bio · aesthetic\_tags · logo\_url · theme · ship\_from\_address · stripe\_account\_id · last\_featured\_at\
Listing · id PK · store\_id FK · name · description · category · brand · era · size · materials · condition · flaws · price\_cents · package\_weight\_oz · status · published\_at · reserved\_until · reserved\_by · hold\_extended · featured\_position\
Order · id PK · listing\_id FK · buyer\_id FK · item\_price\_cents · shipping\_cents · fee\_cents · ship\_to\_address · payment\_id · transfer\_id · refund\_id · tracking\_number · status · created\_at · shipped\_at · delivered\_at · problem\_note · problem\_reported\_at · resolved\_at · buyer\_email · access\_token UK\
BlockedEmail · email PK · reason · blocked\_at\
HoldCooldown · listing\_id FK · visitor\_key · email · wait\_until\
Photo · id PK · listing\_id FK · image\_url · type · position · description\
Measurement · listing\_id PK FK · name PK · inches\
Flag · id PK · listing\_id FK · reporter\_id FK · reason · status

Crow’s foot notation: two bars mean exactly one, a circle and bar mean zero or one, and a circle and fork mean zero or many. PK is a primary key, FK a foreign key and UK a unique value. A listing can have more than one order over time, such as after a refund, but only one active order. A review is unique per order and side, buyer or seller.

## Fields

| Record | Main fields |
| --- | --- |
| User | email, username, interests, shipping address |
| Store | owner, name, web address, bio, aesthetic tags, logo, theme (preset, colors, fonts), ship-from address, Stripe account ID, last featured date |
| Listing | store, name, description, category, era, size on tag, brand, materials, condition, flaws, “unknown” or “none” ticks for brand, materials and flaws, price, package weight in ounces, status, published date, reserved until, reserved by (visitor key of the buyer holding it), hold extended, featured position (1 to 3, empty if not featured) |
| Photo | listing, image, type, position (1 to 8), text description |
| Measurement | listing, name (such as pit to pit or inseam), value in inches |
| Order | listing, buyer, item price, shipping price, platform fee, address, payment ID, transfer ID, refund ID, tracking number, status, dates, problem note, buyer email, private link token (buyer is empty for guests) |
| Review | order, author, rating, comment, date shown, buyer or seller side (author is empty for guests) |
| Flag | listing, reporter, reason, status |
| Follow | user, store |
| HoldCooldown | listing, visitor key (browser), email if typed, wait until |
| Checkout | listing, visitor key, buyer, item and shipping price, email and address until it ends, Stripe session ID, payment ID, refund ID, refund tries and last error, status |

**Sign-in records:** Better Auth keeps password hashes in its own account table and adds session and verification tables, so User has no password field. These tables, and one that counts recent tries for rate limits, were added in milestone 2 and are not in the diagram. User also has a display username, which keeps the capitals the person typed.

**Ship-from address:** stored as street, unit, city, state and ZIP. It is private to the store’s owner.

**Added when needed:** milestone 2 created User and Store without the fields later milestones use, such as interests, shipping address, logo, theme and Stripe account ID. Milestone 3 created Listing, Photo and Measurement without the hold and featured fields. Milestone 4 added the theme and the featured position. Milestone 5 added the hold fields, HoldCooldown, Checkout and Order. The order’s shipping dates, tracking, transfer and problem fields come with milestones 6 and 7. The logo is a fast follow.

**Theme:** one small JSON value. A preset is saved as the names of the preset, palette and font, so improving a palette updates every store that uses it. Your own style is saved as a primary color, an optional accent and a font. The app checks it before saving and after reading. It is empty until the seller picks a style.

**Featured position:** the database allows 1 to 3, once each per store, and only on a published or reserved listing. Selling an item (milestone 5) must clear it.

**Listing status:** draft, published, reserved, sold, removed. A draft may have gaps. The database refuses a published listing without its name, category, era, condition, price and weight.

**Search:** each listing has a search column that Postgres fills in from its name, description, category, era, size, brand and materials.

**Checkout (added in milestone 5):** one try at buying an item, made when a hold starts. It fixes the price, so nothing the browser sends can change it. Its status is open, closed, paid, refund due or refunded. When it closes unpaid, its email and address are erased. When it is paid, they move to the order. It is not in the diagram. A listing has many checkouts, and a paid checkout and its order share a payment ID.

**Holds:** a hold is running while a listing is reserved and `reserved_until` is in the future. Nothing runs when it ends, so every query reads an ended hold as published.

**No second order:** the payment ID is unique, and a listing can have only one order that is not refunded. The database enforces both.

**Order status:** paid, shipped, delivered, released. A problem branches to under review, then released or refunded. A missed ship date ends in refunded.

**Blocked email:** email, reason, date. Checked at checkout.

**Guest checkout:** a buyer needs only an email, and gets a private link to track, report and review. This removes a sign-up step before paying. The tradeoff is that a blocked buyer can return with a new email.

## Key choices and why

Agreed on December 23, 2026.

| Choice | Why | Tradeoff |
| --- | --- | --- |
| One account can buy and sell; a store is optional | No duplicate logins for sellers who also shop | Permissions depend on owning a store |
| A listing is one item, with no quantity | Vintage pieces are one of a kind | Sellers with duplicates list each one |
| Reserve a listing during checkout | Stops two buyers paying for the same item | Abandoned checkouts hide it for 10 minutes, or 20 if extended once |
| A hold records who has it (added December 30) | Only that buyer can pay or extend | One more field to clear when a hold ends |
| Measurements are separate rows | Categories need different measurements, and they stay filterable | One more join |
| Orders copy price and address | Later edits cannot rewrite past sales | Some data is stored twice |
| Money is stored in whole cents | Avoids rounding errors | Converted for display |
| Theme is a small set of named values | Keeps stores distinct and still readable | Less freedom than custom CSS |
| Stripe holds bank details | The app never stores them | Tied to Stripe onboarding |

## Relationships

The diagram does not export to text, so its relationships are listed here.

- A User has zero or one Store. A Store has exactly one owner.
- A User and a Store are linked many-to-many through Follow.
- A Store has many Listings.
- A Listing has many Photos, Measurements, Flags, Orders and HoldCooldowns. Only one Order can be active at a time.
- A User can be the buyer on many Orders. The buyer is empty for guests.
- An Order has up to two Reviews, one from each side.
- A User can write many Reviews and Flags.
- BlockedEmail stands alone and is checked at checkout.
