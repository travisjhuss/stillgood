import { ButtonLink } from "@/components/ui/button";

/** Shown on a store page that has nothing listed. */
export function EmptyRacks() {
  return (
    <section className="flex flex-col items-center gap-4.5 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 120 100"
        width="150"
        height="125"
        strokeWidth="2"
        className="fill-none stroke-ink"
      >
        <path
          d="M14 96V40h14V24h16V10h32v14h16v16h14v56z"
          className="fill-pink"
        />
        <path d="M26 96V46h12V32h13V22h18v10h13v14h12v50" className="fill-paper" />
        <path d="M4 96h112" strokeWidth="4" className="stroke-teal-bright" />
      </svg>
      <h2 className="text-subtitle font-medium tracking-title uppercase">Racks are empty</h2>
      <p className="text-small text-muted">This store has nothing listed right now.</p>
      <div className="w-full max-w-sm">
        <ButtonLink variant="outline" href="/">
          Back to shop
        </ButtonLink>
      </div>
    </section>
  );
}
