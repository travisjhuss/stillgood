import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { PageMain } from "@/components/ui/page-main";
import { SubmitButton } from "@/components/ui/submit-button";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { ItemDetails } from "@/features/listings/components/item-details";
import { toItem } from "@/features/listings/item";
import { publishListingAction } from "@/features/listings/listing-actions";
import { toListingDetails } from "@/features/listings/listing-details";
import { editListingPath, itemPath } from "@/features/listings/listing-paths";
import { findOwnListing } from "@/features/listings/listing-queries";
import { findMissingDetails } from "@/features/listings/listing-rules";
import { hasPayoutsConnected } from "@/features/payouts/payout-status";

export const metadata: Metadata = { title: "Preview" };

/** Shows the seller their draft as buyers will see it, with the button to publish it. */
export default async function PreviewListingPage({
  params,
}: PageProps<"/sell/listings/[id]/preview">) {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);
  const listing = await findOwnListing(user.id, (await params).id);
  if (!listing) notFound();
  if (listing.status === "published") redirect(itemPath(listing.id));

  const missing = findMissingDetails(
    toListingDetails(listing),
    listing.photos.map(({ position }) => position),
  );
  const item = toItem(listing);
  if (missing.length > 0 || !item) redirect(editListingPath(listing.id));

  return (
    <PageMain>
      <Message variant="notice" title="This is a preview.">
        <p>Only you can see it until you publish.</p>
      </Message>
      <ItemDetails
        item={item}
        purchase={<p className="border-2 border-ink px-4 py-3">Buyers see the Buy button here.</p>}
      />
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        {hasPayoutsConnected() ? (
          <form action={publishListingAction.bind(null, listing.id)}>
            <SubmitButton pendingLabel="Publishing">Publish</SubmitButton>
          </form>
        ) : (
          <p className="border-2 border-ink px-4 py-3">
            You cannot publish until payouts are connected. Your draft is saved.
          </p>
        )}
        <ButtonLink variant="outline" href={editListingPath(listing.id)}>
          Back to editing
        </ButtonLink>
      </div>
    </PageMain>
  );
}
