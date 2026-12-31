import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import type { Browser } from "@playwright/test";
import { addTestItem, addTestStore } from "@/features/listings/testing/published-items";
import type { StoreTheme } from "@/features/stores/store-theme";
import { LOCAL_PHOTO_FOLDER, LOCAL_PHOTO_PATH } from "@/lib/photo-storage/local-photo-folder";
import { uniqueWord } from "./seller-listing";

const PHOTO_SIZE = { width: 600, height: 800 };
const JACKET =
  "M38 22l12-8h20l12 8 18 12-6 52-10-2 2-34-4 70H38l-4-70 2 34-10 2-6-52zM50 14l10 14 10-14M60 28v92";

/** Saves a small picture of a jacket where the app looks for photos, and returns its address. */
export async function savePhotoFile(browser: Browser): Promise<string> {
  const page = await browser.newPage({ viewport: PHOTO_SIZE });
  await page.setContent(
    `<body style="margin:0;background:#e8e4dc"><svg viewBox="0 0 120 140" width="600" height="800"><path d="${JACKET}" fill="#a0602c" stroke="#111" stroke-width="2"/></svg>`,
  );
  const photo = await page.screenshot({ type: "jpeg" });
  await page.close();

  const fileName = `${randomUUID()}.jpg`;
  await mkdir(LOCAL_PHOTO_FOLDER, { recursive: true });
  await writeFile(`${LOCAL_PHOTO_FOLDER}/${fileName}`, photo);
  return `${LOCAL_PHOTO_PATH}${fileName}`;
}

type StoreParts = {
  /** The address of the photo every item shows. */
  photoUrl: string;
  theme?: StoreTheme | null;
  /** Names of featured items, in order. */
  featured?: string[];
  /** Names of items that are not featured. */
  others?: string[];
};

/** Adds a store with published items straight to the test database, which is much faster than the forms. */
export async function addStore({ photoUrl, theme = null, featured = [], others = [] }: StoreParts) {
  const store = await addTestStore(`Moonrise Mercantile ${uniqueWord()}`, {
    theme,
    bio: "Seventies suede, denim and odd treasures.",
    aestheticTags: ["western", "70s"],
  });
  for (const [index, name] of featured.entries()) {
    await addTestItem(store.id, { name, size: "M", featuredPosition: index + 1 }, {}, photoUrl);
  }
  for (const name of others) await addTestItem(store.id, { name }, {}, photoUrl);
  return { path: `/stores/${store.slug}`, name: store.name };
}
