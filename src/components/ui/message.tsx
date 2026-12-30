import type { ReactNode } from "react";

type MessageProps = {
  /** "notice" reports news or progress. "error" means something needs fixing. */
  variant: "notice" | "error";
  title: string;
  children?: ReactNode;
};

/**
 * A boxed message. The role makes screen readers announce it when it appears after
 * the page has loaded: politely for a notice, right away for an error.
 */
export function Message({ variant, title, children }: MessageProps) {
  const isError = variant === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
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
