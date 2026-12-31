"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { FieldError } from "@/components/ui/field-errors";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { hasPayoutsConnected } from "@/features/payouts/payout-status";
import { STORE_PATHS } from "@/features/stores/store-paths";
import { featureListing, unfeatureListing } from "./feature-listing";
import { FEATURED_MAX } from "./featured-limit";
import { readListingForm, type ListingFormValues } from "./listing-form";
import { editListingPath, itemPath, previewListingPath } from "./listing-paths";
import { findOwnListing } from "./listing-queries";
import { checkListingForm, findAllProblems } from "./listing-rules";
import { readPhotoFile } from "./photo-file";
import { findPhotoSlot } from "./photo-slots";
import { publishListing, removeListing, saveListing, startDraft } from "./save-listing";
import { removePhoto, savePhoto } from "./save-photo";

export type ListingFormState = {
  /** What the person typed, so a mistake does not clear the form. */
  values: ListingFormValues;
  errors?: FieldError[];
  saved?: boolean;
};

export type PhotoResult = { url: string } | { error: string };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);
  return user;
}

/** Opens the form for a new listing in the signed-in person's store. */
export async function startListingAction(): Promise<void> {
  const user = await requireUser();
  const listingId = await startDraft(user.id);
  redirect(listingId ? editListingPath(listingId) : STORE_PATHS.create);
}

/**
 * Saves the listing form. The "draft" button allows gaps. Any other button needs
 * a complete listing: "preview" then opens the preview, "save" stays on the form.
 */
export async function saveListingAction(
  listingId: string,
  _previous: ListingFormState,
  form: FormData,
): Promise<ListingFormState> {
  const user = await requireUser();
  const listing = await findOwnListing(user.id, listingId);
  if (!listing) notFound();

  const intent = form.get("intent");
  const mustBeComplete = intent !== "draft" || listing.status === "published";
  const values = readListingForm(form);
  const { details, errors } = checkListingForm(values);
  if (!details) {
    const positions = listing.photos.map(({ position }) => position);
    return { values, errors: mustBeComplete ? findAllProblems(values, positions) : errors };
  }

  const result = await saveListing(user.id, listingId, details, { mustBeComplete });
  if (!result) notFound();
  if (result.outcome === "incomplete") return { values, errors: result.errors };

  if (intent === "preview") redirect(previewListingPath(listingId));
  revalidatePath(editListingPath(listingId));
  return { values, saved: true };
}

/** Publishes the signed-in person's draft, then opens its public page. */
export async function publishListingAction(listingId: string): Promise<void> {
  const user = await requireUser();
  // The preview explains this and hides the button, so only a hand-made request gets here.
  if (!hasPayoutsConnected()) redirect(previewListingPath(listingId));

  const result = await publishListing(user.id, listingId);
  if (!result) notFound();
  // The preview sends incomplete drafts back to the form.
  redirect(result.outcome === "saved" ? itemPath(listingId) : previewListingPath(listingId));
}

export type FeatureState = { error?: string };

/** Adds the signed-in person's item to their featured items, or takes it off. */
export async function setFeaturedAction(
  listingId: string,
  shouldFeature: boolean,
): Promise<FeatureState> {
  const user = await requireUser();
  const result = shouldFeature
    ? await featureListing(user.id, listingId)
    : await unfeatureListing(user.id, listingId);
  // Also fixes a page that was out of date, such as one from a second tab.
  revalidatePath(STORE_PATHS.home);

  if (result === "full") {
    return { error: `You can feature ${FEATURED_MAX} items. Stop featuring one first.` };
  }
  return result === "saved" ? {} : { error: "This item can no longer be featured." };
}

/** Removes the signed-in person's published item, or deletes their draft. */
export async function removeListingAction(listingId: string): Promise<void> {
  const user = await requireUser();
  await removeListing(user.id, listingId);
  // Already gone, such as from a second tab, looks the same as just removed.
  revalidatePath(STORE_PATHS.home);
  redirect(STORE_PATHS.home);
}

/** Adds or replaces one photo on the signed-in person's listing. */
export async function savePhotoAction(
  listingId: string,
  position: number,
  form: FormData,
): Promise<PhotoResult> {
  const user = await requireUser();
  const slot = findPhotoSlot(position);
  if (!slot) notFound();

  const photo = await readPhotoFile(form.get("photo"));
  if (!photo) return { error: "That file is not a photo we can use. Try another one." };

  const url = await savePhoto(user.id, listingId, slot, photo);
  if (!url) notFound();
  return { url };
}

/** Takes one photo off the signed-in person's listing. Returns a message if it has to stay. */
export async function removePhotoAction(
  listingId: string,
  position: number,
): Promise<{ error?: string }> {
  const user = await requireUser();
  const slot = findPhotoSlot(position);
  if (!slot) notFound();

  const result = await removePhoto(user.id, listingId, slot);
  if (!result) notFound();
  return result === "required"
    ? { error: "A published item needs this photo. Replace it instead." }
    : {};
}
