import Link from "next/link";

type PaginationProps = {
  page: number;
  pageCount: number;
  /** Returns the address of a page. */
  toPath: (page: number) => string;
};

const LINK_CLASSES = "caps-label flex min-h-11 min-w-11 items-center";

/** Links to the pages before and after this one. Shows nothing when there is only one. */
export function Pagination({ page, pageCount, toPath }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pages" className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
      {page > 1 ? (
        <Link href={toPath(page - 1)} rel="prev" className={LINK_CLASSES}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-small text-muted">
        Page {page} of {pageCount}
      </p>
      {page < pageCount && (
        <Link href={toPath(page + 1)} rel="next" className={`${LINK_CLASSES} justify-end`}>
          Next
        </Link>
      )}
    </nav>
  );
}
