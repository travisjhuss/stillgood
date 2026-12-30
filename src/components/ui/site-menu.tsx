"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { SteppedLine } from "./stepped-line";

/** Matches Tailwind's md size, where the header shows every link and the menu is not needed. */
const DESKTOP_QUERY = "(min-width: 48rem)";

const ROW_CLASSES =
  "flex min-h-16 w-full cursor-pointer items-center gap-3 px-6 text-left text-menu tracking-label uppercase no-underline hover:underline";

type MenuLinkProps = {
  href: string;
  children: ReactNode;
  onFollow: () => void;
  /** Set to false until the page exists, so browsers do not preload a missing page. */
  prefetch?: false;
};

/** One row of the menu. The current page gets a magenta bar and heavier text. */
function MenuLink({ href, children, onFollow, prefetch }: MenuLinkProps) {
  const isCurrent = usePathname() === href;

  return (
    <Link
      href={href}
      prefetch={prefetch}
      onClick={onFollow}
      aria-current={isCurrent ? "page" : undefined}
      className={`${ROW_CLASSES} ${isCurrent ? "font-medium" : "font-light"}`}
    >
      <span
        aria-hidden="true"
        className={`h-7 w-1.5 ${isCurrent ? "bg-magenta" : "bg-transparent"}`}
      />
      {children}
    </Link>
  );
}

type SiteMenuProps = {
  /** Signs the person out, or null when nobody is signed in. */
  signOutAction: (() => Promise<void>) | null;
};

/**
 * The phone menu: a button that opens a drawer. The drawer is a native dialog,
 * so the browser moves focus in, blocks the page behind it, closes it with
 * Escape and returns focus to the button.
 */
export function SiteMenu({ signOutAction }: SiteMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  // Turning a tablet can hide the drawer while it still blocks the page, so close it.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = () => {
      if (desktop.matches) dialog.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="caps-label flex min-h-11 cursor-pointer items-center gap-2 hover:underline"
      >
        <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true" className="shrink-0">
          <path d="M0 1h18M0 7h18M0 13h12" stroke="currentColor" strokeWidth="2" />
        </svg>
        Menu
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        // The content covers the whole drawer, so only a tap on the backdrop hits the dialog itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="site-menu fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-78 max-w-[85vw] border-r-4 border-teal-bright bg-paper text-ink backdrop:bg-ink/60"
      >
        <div className="flex min-h-full flex-col">
          <div className="flex items-center justify-between bg-ink py-2 pr-3 pl-6 text-paper">
            <span className="text-wordmark font-light tracking-wordmark uppercase">Stillgood</span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={close}
              className="flex size-12 cursor-pointer items-center justify-center focus-visible:-outline-offset-4 focus-visible:outline-paper"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 3l14 14M17 3L3 17" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
          <SteppedLine filled />
          <nav aria-label="Menu" className="flex flex-1 flex-col">
            <ul className="mt-3 border-t-2 border-ink *:border-b-2 *:border-ink">
              <li>
                <MenuLink href="/" onFollow={close}>
                  Shop
                </MenuLink>
              </li>
              <li>
                <MenuLink href="/stores" onFollow={close} prefetch={false}>
                  Stores
                </MenuLink>
              </li>
              <li>
                <MenuLink href="/sell" onFollow={close}>
                  Sell
                </MenuLink>
              </li>
              <li>
                {signOutAction ? (
                  <form action={signOutAction} onSubmit={close}>
                    <button type="submit" className={`${ROW_CLASSES} font-light`}>
                      <span aria-hidden="true" className="w-1.5" />
                      Sign out
                    </button>
                  </form>
                ) : (
                  <MenuLink href="/sign-in" onFollow={close}>
                    Sign in
                  </MenuLink>
                )}
              </li>
            </ul>
            <Link
              href="/help"
              prefetch={false}
              onClick={close}
              className="caps-label mt-auto flex min-h-14 items-center px-10.5 no-underline hover:underline"
            >
              Help
            </Link>
          </nav>
        </div>
      </dialog>
    </div>
  );
}
