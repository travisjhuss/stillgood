"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { createStore, saveStoreTheme, updateStore } from "./save-store";
import { STORE_PATHS } from "./store-paths";
import { readStoreForm, storeDetailsSchema, type StoreFormValues } from "./store-rules";
import { parseStoreTheme } from "./store-theme";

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

/** Creates a store for the signed-in person, then moves on to its style. */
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
  // Someone who already has a store, such as from a second tab, gets their store page.
  redirect(result === "saved" ? STORE_PATHS.style : STORE_PATHS.home);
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

export type ThemeFormState = { saved?: boolean; error?: string };

/**
 * Saves the look of the signed-in person's own store. The browser can send anything,
 * so the style is checked again here before it is saved.
 */
export async function saveThemeAction(
  _previous: ThemeFormState,
  sent: unknown,
): Promise<ThemeFormState> {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);

  const theme = parseStoreTheme(sent);
  if (!theme) return { error: "That style did not work. Pick the style, colors and font again." };
  if (!(await saveStoreTheme(user.id, theme))) redirect(STORE_PATHS.create);

  revalidatePath(STORE_PATHS.style);
  return { saved: true };
}
