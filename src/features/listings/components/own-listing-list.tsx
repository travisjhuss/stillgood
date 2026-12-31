import Link from "next/link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { removeListingAction } from "../listing-actions";
import { editListingPath, itemPath } from "../listing-paths";
import type { OwnListing } from "../listing-queries";
import { formatPrice } from "../price";
import { FeatureButton } from "./feature-button";
import { PhotoFrame, rotateFrameColor } from "./photo-frame";

const LINK_CLASSES = "inline-flex min-h-11 min-w-11 items-center";

const STATUS_LABELS: Record<OwnListing["status"], string> = {
  draft: "Draft",
  published: "Published",
  reserved: "On hold, a buyer is checking out",
  sold: "Sold",
  removed: "Removed",
};

/** The seller's own items, with a way to edit and remove the ones that are not held or sold. */
export function OwnListingList({ listings }: { listings: OwnListing[] }) {
  return (
    <ul>
      {listings.map((listing, index) => (
        <OwnListingRow key={listing.id} listing={listing} index={index} />
      ))}
    </ul>
  );
}

function OwnListingRow({ listing, index }: { listing: OwnListing; index: number }) {
  const { id, status, priceCents, photoUrl, featuredPosition } = listing;
  const isPublished = status === "published";
  // The server refuses changes to held and sold items, so do not offer them.
  const canChange = isPublished || status === "draft";
  const isFeatured = featuredPosition !== null;
  const name = listing.name || "Untitled draft";

  return (
    <li className="flex items-start gap-5 border-b border-rule py-4">
      <div className="h-20 w-16 shrink-0">
        <PhotoFrame
          // Decorative here, because the name is right beside it.
          photo={photoUrl ? { url: photoUrl, description: "" } : undefined}
          color={rotateFrameColor(index)}
          sizes="4rem"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-medium wrap-anywhere">
          {name}
          {priceCents !== null && ` · ${formatPrice(priceCents)}`}
        </h3>
        <p className="text-small text-muted">
          {STATUS_LABELS[status]}
          {isFeatured && " · Featured"}
        </p>
        <div className="flex flex-wrap items-start gap-x-6">
          {status !== "draft" && (
            <Link href={itemPath(id)} className={LINK_CLASSES}>
              View<span className="sr-only"> {name}</span>
            </Link>
          )}
          {canChange && (
            <Link href={editListingPath(id)} className={LINK_CLASSES}>
              Edit<span className="sr-only"> {name}</span>
            </Link>
          )}
          {isPublished && (
            <FeatureButton listingId={id} itemName={name} isFeatured={isFeatured} />
          )}
          {canChange && (
            <ConfirmDialog
              trigger={isPublished ? "Sold elsewhere, remove" : "Delete draft"}
              triggerContext={name}
              question={isPublished ? `Remove ${name}?` : `Delete ${name}?`}
              confirmLabel={isPublished ? "Remove item" : "Delete draft"}
              pendingLabel={isPublished ? "Removing" : "Deleting"}
              cancelLabel="Keep it"
              action={removeListingAction.bind(null, id)}
            >
              {isPublished
                ? "Buyers will no longer see it. For now, a removed item cannot be put back."
                : "The draft and its photos will be deleted. This cannot be undone."}
            </ConfirmDialog>
          )}
        </div>
      </div>
    </li>
  );
}
