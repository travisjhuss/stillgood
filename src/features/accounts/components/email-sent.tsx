"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Message } from "@/components/ui/message";
import { PageTitle } from "@/components/ui/page-title";

type EmailSentProps = {
  /** What was sent, worded so it does not reveal whether the email has an account. */
  title: string;
  /** What the person can do next. */
  children: ReactNode;
};

/** Replaces a form once its email is on the way. */
export function EmailSent({ title, children }: EmailSentProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  // The button that had focus is gone, so move focus to the new content.
  useEffect(() => heading.current?.focus(), []);

  return (
    <>
      <PageTitle ref={heading} tabIndex={-1}>
        Check your email
      </PageTitle>
      <div className="flex max-w-xl flex-col gap-6">
        <Message variant="notice" title={title}>
          <p>It works for 1 hour.</p>
        </Message>
        {children}
      </div>
    </>
  );
}
