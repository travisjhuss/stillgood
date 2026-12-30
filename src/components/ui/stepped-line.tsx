type SteppedLineProps = {
  /** Fills the steps with black, for use under a black panel. */
  filled?: boolean;
};

/** The bright teal line that steps down under the marketplace name. */
export function SteppedLine({ filled = false }: SteppedLineProps) {
  return (
    <div aria-hidden="true" className="flex text-teal-bright">
      {/* Each side overlaps the steps by 1px so no gap shows at odd widths. */}
      <span className="-mr-px h-1 flex-1 bg-current" />
      <svg width="62" height="16" viewBox="0 0 62 16" fill="none" className="shrink-0">
        {/* Filled even on white, because the shop's black panel sits behind the steps. */}
        <path
          d="M0 0V2H1V6H11V10H21V14H41V10H51V6H61V2H62V0Z"
          className={filled ? "fill-ink" : "fill-paper"}
        />
        <path
          d="M0 2H1V6H11V10H21V14H41V10H51V6H61V2H62"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="miter"
        />
      </svg>
      <span className="-ml-px h-1 flex-1 bg-current" />
    </div>
  );
}
