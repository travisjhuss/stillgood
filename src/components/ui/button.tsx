import Link from "next/link";
import type { ComponentProps } from "react";

type ButtonVariant = "solid" | "outline";

const BASE_CLASSES =
  "caps-label flex min-h-13 w-full cursor-pointer items-center justify-center border-2 border-ink px-4 py-2 text-center no-underline hover:underline";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // The focus ring sits further out so it clears the offset block.
  solid:
    "bg-ink text-paper shadow-block-bright focus-visible:outline-3 focus-visible:outline-offset-9",
  outline: "bg-paper text-ink",
};

function buttonClasses(variant: ButtonVariant) {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]}`;
}

type ButtonProps = Omit<ComponentProps<"button">, "className"> & { variant?: ButtonVariant };

/**
 * A button that does something on the page. Fills its container, so set the width there.
 * The type defaults to "button" so it never submits a form by accident.
 */
export function Button({ variant = "solid", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant)} {...props} />;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & {
  variant?: ButtonVariant;
};

/** A link to another page that looks like a button. */
export function ButtonLink({ variant = "solid", ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant)} {...props} />;
}
