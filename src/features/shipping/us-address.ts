import { z } from "zod";
import { US_STATES } from "./us-states";

const LINE_MAX_LENGTH = 100;
const LINE_MAX_MESSAGE = `Use at most ${LINE_MAX_LENGTH} characters.`;
const ZIP_PATTERN = /^\d{5}(-\d{4})?$/;

/** A line of an address that must be filled in. */
export const addressLine = (missingMessage: string) =>
  z.string().trim().min(1, missingMessage).max(LINE_MAX_LENGTH, LINE_MAX_MESSAGE);

/** The parts every US address shares, to spread into a form's Zod object. */
export const usAddressShape = {
  unit: z.string().trim().max(LINE_MAX_LENGTH, LINE_MAX_MESSAGE),
  city: addressLine("Enter a city."),
  state: z.string().refine((code) => Object.hasOwn(US_STATES, code), "Choose a state."),
  zip: z.string().trim().regex(ZIP_PATTERN, "Enter a 5 digit ZIP code."),
};
