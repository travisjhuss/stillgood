import Link from "next/link";
import { MAIN_CONTENT_ID } from "./page-main";
import { SiteMenu } from "./site-menu";
import { SteppedLine } from "./stepped-line";

const NAV_ITEM_CLASSES =
  "caps-label min-h-11 min-w-11 items-center whitespace-nowrap no-underline hover:underline";

type NavLinkProps = {
  href: string;
  label: string;
  /** Phones reach these links through the menu. */
  desktopOnly?: boolean;
  /** Lines the text up with the right edge when the 44px touch target is wider than it. */
  alignEnd?: boolean;
  /** Set to false until the page exists, so browsers do not preload a missing page. */
  prefetch?: false;
};

function NavLink({
  href,
  label,
  desktopOnly = false,
  alignEnd = false,
  prefetch,
}: NavLinkProps) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={`${NAV_ITEM_CLASSES} ${
        desktopOnly ? "hidden md:flex" : "flex"
      } ${alignEnd ? "justify-end" : ""}`}
    >
      {label}
    </Link>
  );
}

type SiteHeaderProps = {
  /** Signs the person out, or null when nobody is signed in. */
  signOutAction: (() => Promise<void>) | null;
};

/** The marketplace header shown on every page, with a skip link for keyboard users. */
export function SiteHeader({ signOutAction }: SiteHeaderProps) {
  return (
    <header>
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="caps-label sr-only bg-paper focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:flex focus:min-h-11 focus:items-center focus:px-4"
      >
        Skip to content
      </a>
      <nav
        aria-label="Main"
        className="grid grid-cols-[1fr_auto_1fr] items-center px-5 py-2 md:px-14 md:py-3.5"
      >
        <div className="flex gap-8">
          <SiteMenu signOutAction={signOutAction} />
          <NavLink href="/" label="Shop" desktopOnly />
          <NavLink href="/stores" label="Stores" desktopOnly prefetch={false} />
        </div>
        {/* Tighter letters on the narrowest phones leave a gap beside the menu button. */}
        <Link
          href="/"
          className="flex min-h-11 items-center text-wordmark font-light tracking-wordmark uppercase max-[359px]:tracking-label no-underline hover:underline md:text-wordmark-lg"
        >
          Stillgood
        </Link>
        <div className="flex justify-end gap-8">
          <NavLink href="/sell" label="Sell" alignEnd />
          {signOutAction ? (
            <form action={signOutAction} className="hidden md:block">
              <button type="submit" className={`${NAV_ITEM_CLASSES} flex cursor-pointer`}>
                Sign out
              </button>
            </form>
          ) : (
            <NavLink href="/sign-in" label="Sign in" desktopOnly alignEnd />
          )}
        </div>
      </nav>
      <SteppedLine />
    </header>
  );
}
