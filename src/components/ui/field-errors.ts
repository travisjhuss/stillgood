import type { ZodError } from "zod";

/** A mistake in one field. fieldId is both the field's id and its name in the form. */
export type FieldError = { fieldId: string; message: string };

/** Turns failed validation into one message per field, in the order the fields are defined. */
export function listFieldErrors(error: ZodError): FieldError[] {
  const messages = new Map<string, string>();
  for (const { path, message } of error.issues) {
    const fieldId = String(path[0]);
    if (!messages.has(fieldId)) messages.set(fieldId, message);
  }
  return [...messages].map(([fieldId, message]) => ({ fieldId, message }));
}

/** Finds the message for one field, if it has one. */
export function findFieldError(errors: FieldError[], fieldId: string): string | undefined {
  return errors.find((error) => error.fieldId === fieldId)?.message;
}
