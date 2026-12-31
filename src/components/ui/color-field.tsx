type ColorFieldProps = {
  id: string;
  label: string;
  /** A color as "#" and six digits. */
  value: string;
  onChange: (color: string) => void;
};

/** A labeled color, picked with the browser's own color picker. */
export function ColorField({ id, label, value, onChange }: ColorFieldProps) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-18 cursor-pointer border border-field-line bg-paper p-1"
      />
    </div>
  );
}
