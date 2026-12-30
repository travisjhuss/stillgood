import Link from "next/link";
import { publicStorePath } from "@/features/stores/store-paths";
import type { OpenStore } from "../shop-queries";
import { countPieces } from "../count-pieces";
import { FRAME_SHADOWS, PhotoFrame, rotateFrameColor } from "./photo-frame";

/** How many photos each store shows. A store with fewer items leaves frames empty. */
const PHOTO_PLACES = [0, 1, 2];

/** Every open store, each with up to three photos: one column on phones, two on desktops. */
export function StoreList({ stores }: { stores: OpenStore[] }) {
  return (
    <ul className="grid gap-8 pr-1.5 lg:grid-cols-2 lg:gap-x-14 lg:gap-y-12">
      {stores.map((store, index) => (
        <li key={store.slug} className="min-w-0">
          <Link
            href={publicStorePath(store.slug)}
            className="flex flex-col gap-3 no-underline hover:underline"
          >
            {/* The color block sits behind the whole row, not behind each photo. */}
            <div
              className={`mb-2 grid h-32 grid-cols-3 gap-2 bg-paper md:h-55 ${FRAME_SHADOWS[rotateFrameColor(index)]}`}
            >
              {PHOTO_PLACES.map((place) => {
                const url = store.photoUrls[place];
                return (
                  <PhotoFrame
                    key={place}
                    // Decorative here, because the link is named by the store.
                    photo={url ? { url, description: "" } : undefined}
                    color="none"
                    sizes="(min-width: 64rem) 17vw, 33vw"
                  />
                );
              })}
            </div>
            <h2 className="text-store-name font-medium tracking-title wrap-anywhere uppercase">
              {store.name}
            </h2>
            <p className="text-small text-muted">{countPieces(store.itemCount)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
