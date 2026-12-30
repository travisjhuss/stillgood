/** Address of a published item's public page. */
export const itemPath = (listingId: string) => `/items/${listingId}`;

/** Address of the seller's form for one listing. */
export const editListingPath = (listingId: string) => `/sell/listings/${listingId}/edit`;

/** Address of the page where a seller checks a draft and publishes it. */
export const previewListingPath = (listingId: string) => `/sell/listings/${listingId}/preview`;
