import type { ReactNode } from "react";

/** The id the header's skip link jumps to. */
export const MAIN_CONTENT_ID = "main";

const CONTENT_WIDTHS = {
  /** Fills the page, for grids and photos. */
  full: "",
  /** One centered column at a comfortable reading width, for forms and short pages. */
  narrow: "mx-auto max-w-xl",
};

type PageMainProps = {
  width?: keyof typeof CONTENT_WIDTHS;
  children: ReactNode;
};

/** The main area of a marketplace page, with the standard page padding. */
export function PageMain({ width = "full", children }: PageMainProps) {
  return (
    <main id={MAIN_CONTENT_ID} className="px-6 pt-7 pb-9 md:px-14 md:pt-9 md:pb-16">
      <div className={`flex w-full flex-col gap-8 ${CONTENT_WIDTHS[width]}`}>{children}</div>
    </main>
  );
}
