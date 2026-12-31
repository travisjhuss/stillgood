import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { SectionHeading } from "@/components/ui/section-heading";
import { SubmitButton } from "@/components/ui/submit-button";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { OwnListingList } from "@/features/listings/components/own-listing-list";
import { FEATURED_MAX } from "@/features/listings/featured-limit";
import { startListingAction } from "@/features/listings/listing-actions";
import { listOwnListings } from "@/features/listings/listing-queries";
import { STORE_PATHS, publicStorePath } from "@/features/stores/store-paths";
import { findOwnStore } from "@/features/stores/store-queries";

export const metadata: Metadata = { title: "Your store" };

/** The seller's starting point. Sends new sellers to their next setup step. */
export default async function SellPage() {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signUp);
  const store = await findOwnStore(user.id);
  if (!store) redirect(STORE_PATHS.create);

  const listings = await listOwnListings(user.id);
  const drafts = listings.filter(({ status }) => status === "draft");
  const published = listings.filter(({ status }) => status === "published" || status === "reserved");
  const sold = listings.filter(({ status }) => status === "sold");

  return (
    <PageMain width="narrow">
      <PageTitle>{store.name}</PageTitle>
      <div className="flex flex-col gap-9">
        <form action={startListingAction}>
          <SubmitButton pendingLabel="Opening">List an item</SubmitButton>
        </form>
        <section>
          <SectionHeading numeral="I">Listed</SectionHeading>
          {published.length > 0 ? (
            <>
              <p className="pt-4 text-small text-muted">
                Feature up to {FEATURED_MAX} items to show them first in your store.
              </p>
              <OwnListingList listings={published} />
            </>
          ) : (
            <p className="pt-4">Nothing is listed yet. Items appear here once you publish them.</p>
          )}
        </section>
        <section>
          <SectionHeading numeral="II">Drafts</SectionHeading>
          {drafts.length > 0 ? (
            <OwnListingList listings={drafts} />
          ) : (
            <p className="pt-4">No drafts. You can save a listing at any point and finish it later.</p>
          )}
        </section>
        {sold.length > 0 && (
          <section>
            <SectionHeading numeral="III">Sold</SectionHeading>
            <OwnListingList listings={sold} />
          </section>
        )}
        <div className="flex flex-col gap-6">
          <ButtonLink variant="outline" href={publicStorePath(store.slug)}>
            View your store
          </ButtonLink>
          <ButtonLink variant="outline" href={STORE_PATHS.style}>
            Style your store
          </ButtonLink>
          <ButtonLink variant="outline" href={STORE_PATHS.edit}>
            Edit store details
          </ButtonLink>
        </div>
      </div>
    </PageMain>
  );
}
