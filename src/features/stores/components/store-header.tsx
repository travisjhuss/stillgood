import Link from "next/link";
import { SkipLink } from "@/components/ui/skip-link";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";

const NAV_ITEM_CLASSES = "flex min-h-11 min-w-11 cursor-pointer items-center";

type StoreHeaderProps = {
  store: { name: string; bio: string; aestheticTags: string[] };
  /** Signs the person out, or null when nobody is signed in. */
  signOutAction: (() => Promise<void>) | null;
};

/** The top of a store page, in the store's own style. Replaces the marketplace header. */
export function StoreHeader({ store, signOutAction }: StoreHeaderProps) {
  return (
    <header className="store-header-colors relative bg-paper px-6 pt-3 pb-7 text-center text-ink md:px-14 md:pb-10">
      <SkipLink />
      <nav aria-label="Main" className="flex justify-between gap-4 text-left">
        <Link href="/" className={NAV_ITEM_CLASSES}>
          Back to Stillgood
        </Link>
        {signOutAction ? (
          <form action={signOutAction}>
            <button type="submit" className={`${NAV_ITEM_CLASSES} underline underline-offset-2`}>
              Sign out
            </button>
          </form>
        ) : (
          <Link href={ACCOUNT_PATHS.signIn} className={NAV_ITEM_CLASSES}>
            Sign in
          </Link>
        )}
      </nav>
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 pt-3 md:pt-4">
        <h1 className="store-name-font max-w-full text-[calc(2.375rem*var(--store-name-scale))] leading-[1.15] wrap-anywhere md:text-[calc(4.5rem*var(--store-name-scale))]">
          {store.name}
        </h1>
        {store.bio && <p className="max-w-xl wrap-anywhere whitespace-pre-line">{store.bio}</p>}
        {store.aestheticTags.length > 0 && (
          <ul aria-label="Style tags" className="flex flex-wrap justify-center gap-2">
            {store.aestheticTags.map((tag) => (
              <li key={tag} className="border border-ink px-2 py-0.5 text-small wrap-anywhere">
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>
    </header>
  );
}
