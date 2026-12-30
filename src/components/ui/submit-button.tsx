"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";

type SubmitButtonProps = {
  children: string;
  /** Shown while the form is being sent, such as "Saving". */
  pendingLabel: string;
  variant?: "solid" | "outline";
};

/** Sends the form it sits in, and ignores more presses until that finishes. */
export function SubmitButton({ children, pendingLabel, variant }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    // aria-disabled and not disabled, because a disabled button loses keyboard focus.
    <Button
      type="submit"
      variant={variant}
      aria-disabled={pending}
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
