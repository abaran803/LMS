import { generatePath, Link } from 'react-router';

import { LOAN_RULES } from '@constants/loan.js';
import { ROUTES } from '@constants/routes.js';
import { Badge } from '@core/ui/badge.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@core/ui/table.jsx';
import { cn } from '@utils/cn.js';
import { formatDate, formatDateTime } from '@utils/date.js';
import { formatRupees, getLoanStatus } from '@utils/loan.js';

const HEAD_CLASS = 'h-11 px-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase';
const CELL_CLASS = 'px-4 py-2.5';

const DateCell = ({ value }) => (
  <TableCell className={cn(CELL_CLASS, 'text-muted-foreground')}>
    <time dateTime={value} title={formatDateTime(value)}>
      {formatDate(value)}
    </time>
  </TableCell>
);

/** The return date, or an `On loan` pill (`Overdue` when past the due date). */
const ReturnedCell = ({ loan }) => {
  if (loan.returnedAt) return <DateCell value={loan.returnedAt} />;

  return (
    <TableCell className={CELL_CLASS}>
      {getLoanStatus(loan).isOverdue ? (
        <Badge className="bg-destructive-soft font-semibold text-destructive">Overdue</Badge>
      ) : (
        <Badge className="bg-info-soft font-semibold text-info">On loan</Badge>
      )}
    </TableCell>
  );
};

/** The fine's amount with a Paid / Unpaid badge, or `None`. */
const FineCell = ({ fine }) => (
  <TableCell className={cn(CELL_CLASS, 'text-right')}>
    {fine ? (
      <span className="inline-flex items-center gap-2">
        <span className={cn('font-semibold', !fine.paidAt && 'text-destructive')}>
          {formatRupees(fine.amount)}
        </span>
        {fine.paidAt ? (
          <Badge variant="secondary" className="text-muted-foreground">
            Paid
          </Badge>
        ) : (
          <Badge className="bg-destructive-soft text-destructive">Unpaid</Badge>
        )}
      </span>
    ) : (
      <span className="text-muted-foreground">None</span>
    )}
  </TableCell>
);

const LoanRow = ({ loan }) => (
  <TableRow>
    <TableCell className={CELL_CLASS}>
      <Link
        to={generatePath(ROUTES.BOOK, { bookId: loan.book.id })}
        title={loan.book.title}
        className="block truncate font-semibold hover:underline"
      >
        {loan.book.title}
      </Link>
      <span title={loan.book.author} className="block truncate text-muted-foreground">
        {loan.book.author}
      </span>
    </TableCell>
    <DateCell value={loan.borrowedAt} />
    <DateCell value={loan.dueAt} />
    <ReturnedCell loan={loan} />
    <TableCell className={cn(CELL_CLASS, 'text-muted-foreground')}>
      {loan.renewalCount} of {LOAN_RULES.MAX_RENEWALS}
    </TableCell>
    <FineCell fine={loan.fine} />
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
    {[24, 24, 24, 12].map((width, index) => (
      <TableCell key={index} className={CELL_CLASS}>
        <Skeleton className="h-4" style={{ width: `${width * 4}px` }} />
      </TableCell>
    ))}
    <TableCell className={CELL_CLASS}>
      <Skeleton className="ml-auto h-4 w-16" />
    </TableCell>
  </TableRow>
);

/**
 * The borrowing history's table, as in the prototype: book (title linking to its page, author),
 * borrowed, due, returned (the date, or an `On loan` / `Overdue` pill), renewals used, and the
 * fine (amount with Paid / Unpaid, or `None`). `loans` undefined shows `skeletonRows` skeleton
 * rows; `isStale` dims the rows while the next page loads.
 */
const LoanHistoryTable = ({ loans, isStale = false, skeletonRows = 10 }) => (
  <div
    aria-busy={isStale || !loans}
    className={cn(
      'rounded-xl border bg-card shadow-xs transition-opacity',
      isStale && 'opacity-60',
    )}
  >
    <Table className="min-w-190 table-fixed">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={HEAD_CLASS}>Book</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-32')}>Borrowed</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-32')}>Due</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-32')}>Returned</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-28')}>Renewals</TableHead>
          <TableHead className={cn(HEAD_CLASS, 'w-40 text-right')}>Fine</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loans
          ? loans.map((loan) => <LoanRow key={loan.id} loan={loan} />)
          : Array.from({ length: skeletonRows }, (_, index) => <SkeletonRow key={index} />)}
      </TableBody>
    </Table>
  </div>
);

export default LoanHistoryTable;
