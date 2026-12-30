import type { ComponentProps, ReactNode } from "react";

type FieldText = {
  /** Links the label, hint, error and error summary to the control. */
  id: string;
  label: string;
  hint?: string;
  /** What is wrong and how to fix it. Also marks the field as invalid. */
  error?: string;
};

type ControlProps<Element extends "input" | "textarea" | "select"> = FieldText &
  Omit<ComponentProps<Element>, "id" | "className" | "aria-invalid" | "aria-describedby">;

// Text stays at 16px because iOS zooms the page in on smaller fields.
// The scroll margin keeps the label in view when an error link jumps to the field.
const CONTROL_CLASSES =
  "min-h-11 w-full scroll-mt-12 border-b border-field-line bg-paper py-2 text-body-lg text-ink placeholder:text-muted aria-invalid:border-b-2 aria-invalid:border-magenta";

const hintId = (id: string) => `${id}-hint`;
const errorId = (id: string) => `${id}-error`;

/** Builds the attributes that tie a control to its hint and error text. */
function controlAttributes({ id, hint, error }: Omit<FieldText, "label">) {
  const describedBy = [error && errorId(id), hint && hintId(id)].filter(Boolean).join(" ");

  return {
    id,
    className: CONTROL_CLASSES,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };
}

/** Lays out the label, control, error and hint the same way for every field. */
function FieldLayout({ id, label, hint, error, children }: FieldText & { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col text-small text-muted">
      <label htmlFor={id} className={error ? "text-magenta" : undefined}>
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId(id)} className="pt-1.5 text-magenta">
          <span aria-hidden="true">! </span>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId(id)} className="pt-1.5">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A labeled one-line input. */
export function TextField({ id, label, hint, error, ...inputProps }: ControlProps<"input">) {
  return (
    <FieldLayout id={id} label={label} hint={hint} error={error}>
      <input {...inputProps} {...controlAttributes({ id, hint, error })} />
    </FieldLayout>
  );
}

/** A labeled input for longer text. */
export function TextAreaField({
  id,
  label,
  hint,
  error,
  rows = 4,
  ...textAreaProps
}: ControlProps<"textarea">) {
  return (
    <FieldLayout id={id} label={label} hint={hint} error={error}>
      <textarea rows={rows} {...textAreaProps} {...controlAttributes({ id, hint, error })} />
    </FieldLayout>
  );
}

/** A labeled native select. Pass the options as children. */
export function SelectField({ id, label, hint, error, ...selectProps }: ControlProps<"select">) {
  return (
    <FieldLayout id={id} label={label} hint={hint} error={error}>
      <select {...selectProps} {...controlAttributes({ id, hint, error })} />
    </FieldLayout>
  );
}

type CheckboxFieldProps = { label: string } & Omit<ComponentProps<"input">, "type" | "className">;

/** A checkbox whose whole row can be tapped. */
export function CheckboxField({ label, ...inputProps }: CheckboxFieldProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
      <input type="checkbox" className="size-4.5 shrink-0 accent-ink" {...inputProps} />
      {label}
    </label>
  );
}
