"use client";

import { Button } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";

/** Shown when a page fails to load, such as when the database cannot be reached. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <PageMain width="narrow">
      <PageTitle>Something went wrong</PageTitle>
      <p>This page did not load. Try again in a moment.</p>
      <div className="max-w-sm">
        <Button onClick={retry}>Try again</Button>
      </div>
    </PageMain>
  );
}
