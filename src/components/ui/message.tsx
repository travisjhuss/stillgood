import type { ReactNode } from "react";

type MessageProps = {
  /** "notice" reports news or progress. "error" means something needs fixing. */
  variant: "notice" | "error";
  title: string;
  children?: ReactNode;
  /** Turn this off for text that keeps changing, such as a clock, or it is read out nonstop. */
  isAnnounced?: boolean;
};

/**
 * A boxed message. The role makes screen readers announce it when it appears after
 * the page has loaded: politely for a notice, right away for an error.
 */
export function Message({ variant, title, children, isAnnounced = true }: MessageProps) {
  const isError = variant === "error";

  return (
    <div
      role={isAnnounced ? (isError ? "alert" : "status") : undefined}
      className={`border-2 px-4 py-3 ${
        isError ? "border-magenta" : "border-ink bg-pink shadow-block-teal"
      }`}
    >
      <p className="font-medium">
        {isError && <span aria-hidden="true">! </span>}
        {title}
      </p>
      {children}
    </div>
  );
}
