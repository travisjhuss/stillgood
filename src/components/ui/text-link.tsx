import Link from "next/link";
import type { ComponentProps } from "react";

/** A plain link on its own line, tall enough to tap. */
export function TextLink(props: Omit<ComponentProps<typeof Link>, "className">) {
  return <Link className="inline-flex min-h-11 items-center self-start" {...props} />;
}
