import { z } from "zod";
import { emailRule } from "@/features/accounts/account-rules";
import { addressLine, usAddressShape } from "@/features/shipping/us-address";

/** Checks and tidies what a buyer types. The keys match the names of the fields. */
export const buyerDetailsSchema = z.object({
  email: emailRule,
  fullName: addressLine("Enter your full name."),
  street: addressLine("Enter your street address."),
  ...usAddressShape,
});

/** Buyer details that have passed every check. */
export type BuyerDetails = z.output<typeof buyerDetailsSchema>;
/** The text in each field, exactly as typed. */
export type BuyerFormValues = z.input<typeof buyerDetailsSchema>;

export const EMPTY_BUYER_FORM: BuyerFormValues = {
  email: "",
  fullName: "",
  street: "",
  unit: "",
  city: "",
  state: "",
  zip: "",
};
