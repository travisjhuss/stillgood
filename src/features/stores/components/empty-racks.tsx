import Link from "next/link";
import { STORES_PATH } from "../store-paths";

/** Shown on a store page that has nothing listed, in the store's own style. */
export function EmptyRacks() {
  return (
    <section className="flex flex-col items-center gap-4 py-8 text-center">
      <h2 className="store-name-font text-title">Racks are empty</h2>
      <p>This store has nothing listed right now.</p>
      <Link
        href={STORES_PATH}
        className="store-button flex min-h-12 items-center px-6 no-underline hover:underline"
      >
        See other stores
      </Link>
    </section>
  );
}
