import { PencilIcon, Trash2Icon } from 'lucide-react';
import { generatePath, Link } from 'react-router';

import { AvailabilityBadge } from '@components/BookStatus.jsx';
import DeleteBookDialog from '@components/DeleteBookDialog.jsx';
import EditBookDialog from '@components/EditBookDialog.jsx';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@core/ui/table.jsx';
import { cn } from '@utils/cn.js';

const HEAD_CLASS = 'h-11 px-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase';
const CELL_CLASS = 'px-4 py-2.5';
const EMPTY_VALUE = '—';

const BookRow = ({ book }) => (
  <TableRow>
    <TableCell className={CELL_CLASS}>
      <Link
        to={generatePath(ROUTES.BOOK, { bookId: book.id })}
        title={book.title}
        className="block truncate font-semibold hover:underline"
      >
        {book.title}
      </Link>
      <span title={book.author} className="block truncate text-muted-foreground">
        {book.author}
      </span>
    </TableCell>
    <TableCell className={cn(CELL_CLASS, 'text-muted-foreground tabular-nums')}>
      {book.isbn ?? EMPTY_VALUE}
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
    <TableCell className={CELL_CLASS}>
      <div className="flex justify-end gap-2">
        <EditBookDialog book={book}>
          <Button variant="outline" size="icon-sm" aria-label={`Edit ${book.title}`}>
            <PencilIcon />
          </Button>
        </EditBookDialog>
        <DeleteBookDialog book={book}>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Delete ${book.title}`}
            className="text-destructive hover:text-destructive"
          >
            <Trash2Icon />
          </Button>
        </DeleteBookDialog>
      </div>
    </TableCell>
  </TableRow>
);

const SkeletonRow = () => (
  <TableRow>
    <TableCell className={CELL_CLASS}>
      <div className="space-y-1.5">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3.5 w-32" />
      </div>
    </TableCell>
    {[28, 20, 10, 24].map((width, index) => (
      <TableCell key={index} className={CELL_CLASS}>
        <Skeleton className="h-4" style={{ width: `${width * 4}px` }} />
      </TableCell>
    ))}
    <TableCell className={CELL_CLASS}>
      <div className="flex justify-end gap-2">
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="size-8 rounded-md" />
      </div>
    </TableCell>
  </TableRow>
);

/**
 * The admin book list's table: title (linking to the book's page) and author, ISBN, genre,
 * published year, availability and actions (edit and delete icon buttons opening
 * `EditBookDialog` and `DeleteBookDialog`). Fixed layout: the title column takes the width the
 * others leave, and long text ends in an ellipsis (the full text on hover). `books` undefined
 * shows `skeletonRows` skeleton rows; `isStale` dims the rows while the next page loads.
 */
const AdminBooksTable = ({ books, isStale = false, skeletonRows = 10 }) => (
  <div
    aria-busy={isStale || !books}
    className={cn(
      'rounded-xl border bg-card shadow-xs transition-opacity',
      isStale && 'opacity-60',
    )}
  >
    <Table className="min-w-235 table-fixed">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={HEAD_CLASS}>Title</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-40')}>ISBN</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-44')}>Genre</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-20')}>Year</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-36')}>Status</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-28 text-right')}>Actions</TableHead>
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

export default AdminBooksTable;
