import type { ReactNode } from "react";
import { MarketplaceHeader } from "@/features/accounts/components/marketplace-header";

/** Puts the marketplace header on every page except seller stores, which have their own. */
export default function MarketplaceLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <MarketplaceHeader />
      {children}
    </>
  );
}
