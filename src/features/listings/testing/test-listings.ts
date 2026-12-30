import { TICKED, type ListingFormValues } from "../listing-form";

/** A complete listing form, once front and back photos are added. */
export const VALID_LISTING_FORM: ListingFormValues = {
  name: "Suede fringe jacket",
  description: "Tan suede, snap front, long back fringe.",
  category: "outerwear",
  era: "1970s",
  size: "M",
  brand: "",
  brandUnknown: TICKED,
  materials: "Suede",
  materialsUnknown: "",
  condition: "good",
  flaws: "Light darkening at the cuffs",
  noFlaws: "",
  price: "85",
  weight: "3",
  measurements: { "pit-to-pit": "20", shoulders: "17", sleeve: "24", length: "27.5" },
  photoDescriptions: { 1: "Front of a tan fringe jacket", 2: "Back with long fringe" },
};

/** The smallest file that counts as a JPEG here: its first bytes. */
export const TINY_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
