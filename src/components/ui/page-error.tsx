"use client";

import { Button, ButtonLink } from "./button";
import { PageMain } from "./page-main";
import { PageTitle } from "./page-title";

/** Shown when a page fails to load, such as when the database cannot be reached. */
export function PageError({ retry }: { retry: () => void }) {
  return (
    <PageMain width="narrow">
      <PageTitle>Something went wrong</PageTitle>
      <p>This page did not load. Try again in a moment.</p>
      <div className="flex max-w-sm flex-col gap-6">
        <Button onClick={retry}>Try again</Button>
        <ButtonLink variant="outline" href="/">
          Back to shop
        </ButtonLink>
      </div>
    </PageMain>
  );
}
