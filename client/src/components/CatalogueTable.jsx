import { BookIcon } from 'lucide-react';
import { generatePath, Link } from 'react-router';

import { AvailabilityBadge } from '@components/BookStatus.jsx';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@core/ui/table.jsx';
import { cn } from '@utils/cn.js';

const HEAD_CLASS = 'h-11 px-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase';
const CELL_CLASS = 'px-4 py-2.5';
const EMPTY_VALUE = '—';

const BookRow = ({ book }) => {
  const bookPath = generatePath(ROUTES.BOOK, { bookId: book.id });

  return (
    <TableRow>
      <TableCell className={CELL_CLASS}>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11.5 w-8.5 flex-none items-center justify-center rounded-sm bg-secondary text-muted-foreground"
          >
            <BookIcon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <Link
              to={bookPath}
              title={book.title}
              className="block truncate font-semibold hover:underline"
            >
              {book.title}
            </Link>
            <span title={book.author} className="block truncate text-muted-foreground">
              {book.author}
            </span>
          </span>
        </div>
      </TableCell>
      <TableCell
        title={book.genre ?? undefined}
        className={cn(CELL_CLASS, 'truncate text-muted-foreground')}
      >
        {book.genre ?? EMPTY_VALUE}
      </TableCell>
      <TableCell className={cn(CELL_CLASS, 'text-muted-foreground tabular-nums')}>
        {book.publishedYear ?? EMPTY_VALUE}
      </TableCell>
      <TableCell className={CELL_CLASS}>
        <AvailabilityBadge isAvailable={book.isAvailable} />
      </TableCell>
      <TableCell className={cn(CELL_CLASS, 'text-right')}>
        <Button asChild variant="outline" size="sm">
          <Link to={bookPath} aria-label={`View ${book.title}`}>
            View
          </Link>
        </Button>
      </TableCell>
    </TableRow>
  );
};

const SkeletonRow = () => (
  <TableRow>
    <TableCell className={CELL_CLASS}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-11.5 w-8.5 rounded-sm" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
    </TableCell>
    {[24, 12, 24].map((width, index) => (
      <TableCell key={index} className={CELL_CLASS}>
        <Skeleton className="h-4" style={{ width: `${width * 4}px` }} />
      </TableCell>
    ))}
    <TableCell className={CELL_CLASS}>
      <Skeleton className="ml-auto h-8 w-16" />
    </TableCell>
  </TableRow>
);

/**
 * The catalogue's table: book (a cover tile, the title linking to the book's page, the author),
 * genre, published year, availability and a View button. Fixed layout: the book column takes the
 * width the others leave, and long text ends in an ellipsis (the full text on hover). `books` undefined shows
 * `skeletonRows` skeleton rows; `isStale` dims the rows while the next page loads.
 */
const CatalogueTable = ({ books, isStale = false, skeletonRows = 10 }) => (
  <div
    aria-busy={isStale || !books}
    className={cn(
      'rounded-xl border bg-card shadow-xs transition-opacity',
      isStale && 'opacity-60',
    )}
  >
    <Table className="min-w-190 table-fixed">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={HEAD_CLASS}>Book</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-44')}>Genre</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-20')}>Year</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-36')}>Status</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-24')}>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {books
          ? books.map((book) => <BookRow key={book.id} book={book} />)
          : Array.from({ length: skeletonRows }, (_, index) => <SkeletonRow key={index} />)}
      </TableBody>
    </Table>
  </div>
);

export default CatalogueTable;
