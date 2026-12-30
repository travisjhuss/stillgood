import type { ReactNode } from "react";

/** The one h1 on a marketplace page, in large capitals set left. */
export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-title font-medium tracking-title uppercase md:text-title-lg">{children}</h1>
  );
}
