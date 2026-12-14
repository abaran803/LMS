import { BookIcon } from 'lucide-react';
import { useState } from 'react';

import { AvailabilityBadge } from '@components/BookStatus.jsx';
import { Badge } from '@core/ui/badge.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { getBookCoverUrl } from '@utils/book.js';

const COVER_CLASS = 'aspect-[5/7] w-full max-w-65 shrink-0 overflow-hidden rounded-lg border';

// Shown for an optional field the admin left empty.
const NotSet = () => <span className="font-normal text-muted-foreground">Not set</span>;

// The cover image; a plain book tile when it fails to load.
const BookCover = ({ book }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className={`${COVER_CLASS} flex items-center justify-center bg-muted text-muted-foreground`}
      >
        <BookIcon className="size-12" />
      </div>
    );
  }

  return (
    <img
      src={getBookCoverUrl(book)}
      alt={`Cover of ${book.title}`}
      onError={() => setFailed(true)}
      className={`${COVER_CLASS} bg-muted object-cover`}
    />
  );
};

/**
 * One book's page, as in the prototype: the cover, then availability and genre badges, the title
 * (the page's `h1`), the author, `children` (e.g. the borrow card), "About this book" (only with a
 * description) and an ISBN / Publisher / Published / Genre grid.
 */
const BookDetails = ({ book, children }) => (
  <div className="flex flex-wrap items-start gap-10">
    <BookCover book={book} />

    <div className="flex min-w-0 flex-1 basis-105 flex-col gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <AvailabilityBadge isAvailable={book.isAvailable} />
          {book.genre && (
            <Badge variant="secondary" className="text-muted-foreground">
              {book.genre}
            </Badge>
          )}
        </div>
        <h1 className="text-3xl font-semibold break-words">{book.title}</h1>
        <p className="text-base break-words text-muted-foreground">by {book.author}</p>
      </div>

      {children}

      {book.description && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">About this book</h2>
          <p className="max-w-170 break-words whitespace-pre-line text-muted-foreground">
            {book.description}
          </p>
        </section>
      )}

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2">
        {[
          ['ISBN', book.isbn],
          ['Publisher', book.publisher],
          ['Published', book.publishedYear],
          ['Genre', book.genre],
        ].map(([label, value]) => (
          <div key={label} className="bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-medium break-words">{value ?? <NotSet />}</dd>
          </div>
        ))}
      </dl>
    </div>
  </div>
);

/** The same shape as `BookDetails`, while the book loads. */
export const BookDetailsSkeleton = () => (
  <div aria-busy="true" className="flex flex-wrap items-start gap-10">
    <Skeleton className="aspect-[5/7] w-full max-w-65 rounded-lg" />
    <div className="flex min-w-0 flex-1 basis-105 flex-col gap-5">
      <div className="space-y-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  </div>
);

export default BookDetails;
