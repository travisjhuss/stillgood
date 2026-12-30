import type { ReactNode } from "react";

type SectionHeadingProps = {
  /** Roman numeral shown on the pink tag, such as "II". */
  numeral: string;
  /** Heading level, so the heading fits the page outline. */
  level?: 2 | 3;
  children: ReactNode;
};

/** Heading for a numbered form section: a numeral tag, the title and a rule. */
export function SectionHeading({ numeral, level = 2, children }: SectionHeadingProps) {
  const Heading = level === 2 ? "h2" : "h3";

  return (
    <Heading className="caps-label flex items-center gap-3">
      {/* Decorative: the order of the sections already gives the number. */}
      <span aria-hidden="true" className="min-w-8 bg-pink px-2 py-0.5 text-center">
        {numeral}
      </span>
      {children}
      <span aria-hidden="true" className="flex-1 border-t-2 border-ink" />
    </Heading>
  );
}
