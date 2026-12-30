import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { ListingForm } from "@/features/listings/components/listing-form";
import { toListingDetails } from "@/features/listings/listing-details";
import { toFormValues } from "@/features/listings/listing-form";
import { findOwnListing } from "@/features/listings/listing-queries";

export const metadata: Metadata = { title: "Edit listing" };

/** The form for one of the seller's own drafts or published items. */
export default async function EditListingPage({ params }: PageProps<"/sell/listings/[id]/edit">) {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);
  const listing = await findOwnListing(user.id, (await params).id);
  if (!listing) notFound();

  const isPublished = listing.status === "published";
  return (
    <PageMain width="narrow">
      <PageTitle>{isPublished || listing.name ? "Edit listing" : "New listing"}</PageTitle>
      <ListingForm
        listingId={listing.id}
        isPublished={isPublished}
        values={toFormValues(toListingDetails(listing))}
        photoUrls={Object.fromEntries(
          listing.photos.map(({ position, imageUrl }) => [position, imageUrl]),
        )}
      />
    </PageMain>
  );
}
