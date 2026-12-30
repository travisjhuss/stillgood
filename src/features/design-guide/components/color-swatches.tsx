const SWATCHES = [
  { name: "Paper", use: "Page background", className: "bg-paper" },
  { name: "Ink", use: "Text, outlines, main buttons", className: "bg-ink" },
  { name: "Muted", use: "Labels and hints", className: "bg-muted" },
  { name: "Magenta", use: "Errors and accents", className: "bg-magenta" },
  { name: "Teal", use: "Blocks behind notices", className: "bg-teal" },
  { name: "Bright teal", use: "Decoration only", className: "bg-teal-bright" },
  { name: "Pink", use: "Notices and numeral tags", className: "bg-pink" },
  { name: "Violet", use: "Blocks behind photos", className: "bg-violet" },
];

/** Shows each marketplace color with its name and job. */
export function ColorSwatches() {
  return (
    <ul className="grid grid-cols-2 gap-5 md:grid-cols-4">
      {SWATCHES.map(({ name, use, className }) => (
        <li key={name}>
          <div className={`h-16 border-2 border-ink ${className}`} />
          <p className="pt-2 font-medium">{name}</p>
          <p className="text-small text-muted">{use}</p>
        </li>
      ))}
    </ul>
  );
}
