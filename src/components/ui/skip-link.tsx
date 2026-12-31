import { MAIN_CONTENT_ID } from "./page-main";

/** Lets keyboard users jump past a header. Hidden until it has focus. Put it first in the header. */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="caps-label sr-only bg-paper text-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:flex focus:min-h-11 focus:items-center focus:px-4"
    >
      Skip to content
    </a>
  );
}
