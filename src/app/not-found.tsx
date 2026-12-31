import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { MarketplaceHeader } from "@/features/accounts/components/marketplace-header";

export const metadata: Metadata = { title: "Page not found" };

/** Shown for any address without a page, including header links that are not built yet. */
export default function NotFoundPage() {
  return (
    <>
      {/* This page replaces the marketplace layout, so it brings the header itself. */}
      <MarketplaceHeader />
      <PageMain width="narrow">
        <PageTitle>Page not found</PageTitle>
        <p>This page may not be built yet, or the link may be wrong.</p>
        <div className="max-w-sm">
          <ButtonLink href="/">Back to shop</ButtonLink>
        </div>
      </PageMain>
    </>
  );
}
