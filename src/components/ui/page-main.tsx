import type { ReactNode } from "react";

/** The id the header's skip link jumps to. */
export const MAIN_CONTENT_ID = "main";

/** The main area of a marketplace page, with the standard page padding. */
export function PageMain({ children }: { children: ReactNode }) {
  return (
    <main
      id={MAIN_CONTENT_ID}
      className="flex flex-col gap-8 px-6 pt-7 pb-9 md:px-14 md:pt-9 md:pb-16"
    >
      {children}
    </main>
  );
}
