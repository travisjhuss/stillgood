"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { createStore, updateStore } from "./save-store";
import { STORE_PATHS } from "./store-paths";
import { readStoreForm, storeDetailsSchema, type StoreFormValues } from "./store-rules";

export type StoreFormState = {
  /** What the person typed, so a mistake does not clear the form. */
  values: StoreFormValues;
  errors?: FieldError[];
  saved?: boolean;
};

const NAME_TAKEN: FieldError = {
  fieldId: "name",
  message: "That store name, or one very close to it, is taken. Try another one.",
};

/** Creates a store for the signed-in person, then opens their store page. */
export async function createStoreAction(
  _previous: StoreFormState,
  form: FormData,
): Promise<StoreFormState> {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);

  const values = readStoreForm(form);
  const details = storeDetailsSchema.safeParse(values);
  if (!details.success) return { values, errors: listFieldErrors(details.error) };

  const result = await createStore(user.id, details.data);
  if (result === "name-taken") return { values, errors: [NAME_TAKEN] };
  // Also reached by someone who already has a store, such as from a second tab.
  redirect(STORE_PATHS.home);
}

/** Saves changes to the signed-in person's own store. Any store id in the form is ignored. */
export async function updateStoreAction(
  _previous: StoreFormState,
  form: FormData,
): Promise<StoreFormState> {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);

  const values = readStoreForm(form);
  const details = storeDetailsSchema.safeParse(values);
  if (!details.success) return { values, errors: listFieldErrors(details.error) };

  const result = await updateStore(user.id, details.data);
  if (result === "name-taken") return { values, errors: [NAME_TAKEN] };
  if (result === "no-store") redirect(STORE_PATHS.create);

  revalidatePath(STORE_PATHS.edit);
  return { values, saved: true };
}
