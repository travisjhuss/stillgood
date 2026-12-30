import type { ComponentProps } from "react";

/** The one h1 on a marketplace page, in large capitals set left. Long words wrap on phones. */
export function PageTitle(props: Omit<ComponentProps<"h1">, "className">) {
  return (
    <h1
      className="text-title font-medium tracking-title wrap-anywhere uppercase md:text-title-lg"
      {...props}
    />
  );
}
