import { BookIcon } from 'lucide-react';
import { generatePath, Link } from 'react-router';

import RenewLoanButton from '@components/RenewLoanButton.jsx';
import ReturnLoanDialog from '@components/ReturnLoanDialog.jsx';
import { LOAN_RULES } from '@constants/loan.js';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { cn } from '@utils/cn.js';
import { formatDate, formatDateTime } from '@utils/date.js';
import { getLoanStatus, pluralizeDays } from '@utils/loan.js';

const CARD_CLASS =
  'flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl border bg-card px-5 py-4 shadow-xs';
const LABEL_CLASS = 'text-xs text-muted-foreground';

// One bar per allowed renewal, filled for each one used.
const RenewalPips = ({ used }) => (
  <div aria-hidden="true" className="mt-1.5 flex gap-1">
    {Array.from({ length: LOAN_RULES.MAX_RENEWALS }, (_, index) => (
      <span
        key={index}
        className={cn('h-1.5 w-7 rounded-full', index < used ? 'bg-primary' : 'bg-secondary')}
      />
    ))}
  </div>
);

/**
 * One open loan on "My loans", as in the prototype: a book tile, the title (linking to the book)
 * and author with the borrowed date, the due date with the days left (or, when overdue, the days
 * late and the fine so far), the renewals used, and Renew and Return buttons.
 */
const LoanCard = ({ loan }) => {
  const { book } = loan;
  const { isOverdue, daysLeft, daysOverdue, fineSoFar } = getLoanStatus(loan);

  return (
    <article aria-label={book.title} className={CARD_CLASS}>
      <span
        aria-hidden="true"
        className="flex h-15 w-11 flex-none items-center justify-center rounded-sm bg-secondary text-muted-foreground"
      >
        <BookIcon className="size-5" />
      </span>

      <div className="min-w-0 flex-[1_1_240px]">
        <Link
          to={generatePath(ROUTES.BOOK, { bookId: book.id })}
          className="block truncate text-[15px] font-semibold hover:underline"
          title={book.title}
        >
          {book.title}
        </Link>
        <p className="truncate text-muted-foreground" title={book.author}>
          {book.author} · borrowed{' '}
          <time dateTime={loan.borrowedAt} title={formatDateTime(loan.borrowedAt)}>
            {formatDate(loan.borrowedAt)}
          </time>
        </p>
      </div>

      <div className="flex-[0_1_190px]">
        <p className={LABEL_CLASS}>Due</p>
        <time dateTime={loan.dueAt} title={formatDateTime(loan.dueAt)} className="font-semibold">
          {formatDate(loan.dueAt)}
        </time>
        {isOverdue ? (
          <p className="text-[13px] font-semibold text-destructive">
            {pluralizeDays(daysOverdue)} overdue · Rs {fineSoFar} so far
          </p>
        ) : (
          <p className="text-[13px] text-muted-foreground">{pluralizeDays(daysLeft)} left</p>
        )}
      </div>

      <div className="flex-[0_1_150px]">
        <p className={LABEL_CLASS}>Renewals</p>
        <RenewalPips used={loan.renewalCount} />
        <p className="mt-1 text-[13px] text-muted-foreground">
          {loan.renewalCount} of {LOAN_RULES.MAX_RENEWALS} used
        </p>
      </div>

      <div className="flex gap-2">
        <RenewLoanButton loan={loan} />
        <ReturnLoanDialog loan={loan}>
          <Button size="lg" aria-label={`Return ${book.title}`}>
            Return
          </Button>
        </ReturnLoanDialog>
      </div>
    </article>
  );
};

/** A `LoanCard`-shaped placeholder while the loans load. */
export const LoanCardSkeleton = () => (
  <div aria-hidden="true" className={CARD_CLASS}>
    <Skeleton className="h-15 w-11 flex-none rounded-sm" />
    <div className="flex-[1_1_240px] space-y-2">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-4 w-64" />
    </div>
    <div className="flex-[0_1_190px] space-y-2">
      <Skeleton className="h-3 w-10" />
      <Skeleton className="h-4 w-24" />
    </div>
    <div className="flex-[0_1_150px] space-y-2">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-1.5 w-23" />
    </div>
    <div className="flex gap-2">
      <Skeleton className="h-10 w-20 rounded-md" />
      <Skeleton className="h-10 w-20 rounded-md" />
    </div>
  </div>
);

export default LoanCard;
