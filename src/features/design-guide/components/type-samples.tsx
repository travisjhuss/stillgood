/** Shows the text styles used across the marketplace. */
export function TypeSamples() {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-title font-medium tracking-title uppercase md:text-title-lg">Page title</p>
      <p className="text-subtitle font-medium tracking-title uppercase">Subtitle</p>
      <p className="caps-label">Label, button and navigation</p>
      <p>Body text. Tan suede, snap front, long back fringe.</p>
      <p className="text-small text-muted">Small text for hints and details.</p>
    </div>
  );
}
