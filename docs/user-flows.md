# Vintage marketplace user flows

Version 1 flows for sellers and buyers, built from Travis’s notes. There are no offers in version 1, and payments run in test mode.

## Seller flow

### Sign up and set up the store

1. Create an account with email, password and username, then verify the email. The email must be verified before the store is set up. A username cannot be changed in version 1.
2. Name the store. The name and its web address must be unique. The address comes from the first name and stays the same if the name changes.
3. Add a ship-from address in the US and, optionally, a bio and up to five aesthetic tags.
4. Pick an era preset with its colors and font, or bring your own colors and font, next to a live preview. This can be skipped, and the store is plain black and white until then. Logos are a fast follow.
5. View the store.
6. Connect payouts through Stripe. Stripe collects bank details, so the app never stores them.

Sellers can save drafts before payouts are connected, but cannot publish.

### List an item

1. Add photos first: front and back required, then tag, flaws and up to four extra angles. Each photo needs a short text description before publishing.
2. Enter the name and description.
3. Pick category and era, and add the size on the tag if there is one. An “unsure” era is allowed.
4. Enter measurements, using fields that fit the category (a jacket and jeans differ).
5. Add brand and materials, each with an “unknown” choice.
6. Record condition and flaws, or confirm there are none.
7. Set the price and package weight.
8. Preview and publish, or save as a draft.

A tag photo is encouraged but optional.

### Sell and ship

1. The seller is notified, and the item shows as sold automatically.
2. Get a QR code and have the post office print the label.
3. Pack and drop off within a set time, such as 3 business days.
4. Tracking updates the order.
5. Payment is released after delivery and a short problem window.
6. Rate the buyer.

**Sold elsewhere:** the seller removes the listing, after an “Are you sure?” step because it cannot be put back until milestone 8.

**Featured items:** the seller can feature up to three published items. They show one at a time at the top of the store, moved with arrows or a swipe, with no auto-play. Sellers add and remove them from their list of items, and new ones go last. A sold or removed item drops out. Featured items are not repeated further down the store. With one featured item there are no arrows or count, and with none the section is hidden.

## Buyer flow

### Find an item

1. Browse, search and view items without an account. The browse page features one store at a time, rotating weekly.
2. Filter by category, era and price. Measurements can be filtered once a category is picked, because each category has its own.
3. Open a listing or visit the seller’s store.
4. Flag an item as “not vintage” if it looks wrong.

### Sign up

1. Buyers can check out as a guest with just an email. An account (email, password, username) is needed only to follow a store or sell.
2. Optionally add interests and “looking for” items. This can be skipped.

### Buy

1. Buy the item. Version 1 sells one item per checkout.
2. Enter the shipping address and see item price, shipping and total.
3. Pay with a test card.
4. Get a confirmation email with a private order link, then tracking. Guests use that link to track, report a problem and review.
5. After delivery, confirm it arrived or report a problem within 3 days.
6. Rate the seller.

## Payments and shipping

**Proposed change to the notes:** charge the buyer at purchase, hold the money, and release it to the seller after delivery. This way nobody ships an unpaid item.

- Stripe describes [separate charges and transfers](https://docs.stripe.com/connect/marketplace/tasks/accept-payment) for holding funds until goods are delivered.
- Labels with a QR code, printed at the post office, are available through [Shippo](https://docs.goshippo.com/shipments/qr-code) or [EasyPost](https://support.easypost.com/hc/en-us/articles/4404533889677-USPS-Label-Broker). A code may not be returned for every shipment.
- Running this for real would mean the platform handles refunds and card disputes.

## Problem cases

Proposed handling for version 1:

| Case | Handling |
| --- | --- |
| Two buyers check out at once | Reserve the item for the first for 10 minutes. Warn at 2 minutes left and allow one 10-minute extension. Leaving checkout does not restart the clock. After a hold runs out, that buyer waits 30 minutes to hold the same item again. The wait follows the browser and the email |
| One buyer holds many items | Each buyer can hold three items at once |
| A seller buys their own item | Refused while they are signed in |
| Payment fails | Item stays listed |
| Payment finishes after the hold ran out | Complete the order if the item is still free. Refund in full automatically if someone else holds or bought it. A refund that fails is recorded and tried again until it works |
| Seller does not ship in time | Cancel and refund |
| Buyer reports a problem | Hold the payout and review by hand |
| Tracking never shows delivery | Review by hand |
| Item flagged as not vintage | Stays up until reviewed |

## Version 1 rules

- The buyer pays shipping, shown clearly before paying. It is a flat price by package weight, anywhere in the US:

  | Up to | Price |
  | --- | --- |
  | 1 lb | $9.50 |
  | 2 lb | $11.00 |
  | 5 lb | $15.00 |
  | 10 lb | $18.00 |
  | 20 lb | $27.00 |

- Packages over 20 lb cannot be listed.
- An address and email from a checkout that is never paid are deleted once the hold is over, within about a day at most.
- No returns for fit or change of mind. An item that is not as described, or never arrives, can be refunded after review.
- Travis, as admin, decides problem reports within 3 days.
- The platform fee is 0%. The setting is built so it can change later.
- One account can both buy and sell.
- Buyer and seller can each leave a quick review. Ratings stay hidden until both submit, or until 7 days pass.
- Guest checkout is allowed. The admin can block an email address from buying after a problem.

## Open questions

None right now.
