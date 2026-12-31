import type { CSSProperties, ReactNode } from "react";

type Choice<Value extends string> = {
  value: Value;
  label: string;
  /** Shown before the label, such as a color sample. Decorative, so hide it from screen readers. */
  sample?: ReactNode;
  /** Changes the label's look, such as showing a font's name in that font. */
  labelStyle?: CSSProperties;
};

type ChoiceGroupProps<Value extends string> = {
  /** The name the radio buttons share. */
  name: string;
  legend: string;
  choices: Choice<Value>[];
  chosen: Value;
  onChoose: (value: Value) => void;
};

/**
 * Pick one of a few boxes. They are native radio buttons, so arrow keys move between
 * them. The chosen one gets a check mark and a thicker outline, not only a color.
 */
export function ChoiceGroup<Value extends string>({
  name,
  legend,
  choices,
  chosen,
  onChoose,
}: ChoiceGroupProps<Value>) {
  return (
    <fieldset className="min-w-0">
      <legend className="pb-2.5 font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {choices.map(({ value, label, sample, labelStyle }) => {
          const isChosen = value === chosen;
          return (
            <label
              key={value}
              className={`relative flex min-h-11 min-w-11 cursor-pointer items-center gap-2 px-3.5 py-1.5 outline-offset-3 outline-ink has-focus-visible:outline-2 ${
                // The margin makes up for the thinner outline, so the rows keep their height.
                isChosen ? "border-3 border-ink" : "m-0.5 border border-field-line"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={value}
                checked={isChosen}
                onChange={() => onChoose(value)}
                className="sr-only"
              />
              {isChosen && <span aria-hidden="true">✓</span>}
              {sample}
              <span style={labelStyle}>{label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
