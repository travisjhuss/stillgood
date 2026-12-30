"use client";

import { useId, useRef, type ReactNode } from "react";
import { Button } from "./button";
import { SubmitButton } from "./submit-button";

type ConfirmDialogProps = {
  /** The text of the button that opens the question. */
  trigger: string;
  /** Tells screen readers which one of several this button is for, such as the item's name. */
  triggerContext: string;
  question: string;
  /** What will happen, and whether it can be undone. */
  children: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  cancelLabel: string;
  action: () => Promise<void>;
};

/**
 * A link-style button that asks before it acts. The question is a native dialog,
 * so the browser holds focus inside, closes it with Escape and returns focus.
 */
export function ConfirmDialog({
  trigger,
  triggerContext,
  question,
  children,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  action,
}: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="min-h-11 min-w-11 cursor-pointer text-left underline underline-offset-2 hover:decoration-2"
      >
        {trigger}
        <span className="sr-only">: {triggerContext}</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-full max-w-[min(26rem,calc(100vw-2rem))] border-2 border-ink bg-paper text-ink backdrop:bg-ink/60"
      >
        <form action={action} className="flex flex-col gap-5 p-6">
          <h2 id={titleId} className="text-subtitle font-medium wrap-anywhere">
            {question}
          </h2>
          <p>{children}</p>
          {/* First, so the safe choice is the one with focus when the question opens. */}
          <Button variant="outline" onClick={() => dialog.current?.close()}>
            {cancelLabel}
          </Button>
          <SubmitButton pendingLabel={pendingLabel}>{confirmLabel}</SubmitButton>
        </form>
      </dialog>
    </>
  );
}
