"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";

type SubmitButtonProps = {
  children: string;
  /** Shown while the form is being sent, such as "Saving". */
  pendingLabel: string;
  variant?: "solid" | "outline";
  /** Tells the server which button was pressed, for forms with more than one. */
  intent?: string;
};

/** The form field that holds the pressed button's intent. */
const INTENT_FIELD = "intent";

/** Sends the form it sits in, and ignores more presses until that finishes. */
export function SubmitButton({ children, pendingLabel, variant, intent }: SubmitButtonProps) {
  const { pending, data } = useFormStatus();
  const isSending = pending && (!intent || data?.get(INTENT_FIELD) === intent);

  return (
    // aria-disabled and not disabled, because a disabled button loses keyboard focus.
    <Button
      type="submit"
      name={intent && INTENT_FIELD}
      value={intent}
      variant={variant}
      aria-disabled={pending}
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
    >
      {isSending ? pendingLabel : children}
    </Button>
  );
}
