import { BookIcon } from 'lucide-react';
import { generatePath, Link } from 'react-router';

import CancelReservationDialog from '@components/CancelReservationDialog.jsx';
import CollectReservationButton from '@components/CollectReservationButton.jsx';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { formatDate, formatDateTime } from '@utils/date.js';
import { pluralizeDays } from '@utils/loan.js';
import { getReservationDaysLeft } from '@utils/reservation.js';

const CARD_CLASS =
  'flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl border bg-card px-5 py-4 shadow-xs';

/**
 * One active reservation on "My loans", as in the prototype: a book tile, the title (linking to
 * the book) and author with the reserved date, a "Ready to collect" pill with the collect-by date
 * and the days left, an outline "Cancel reservation" button that asks first and a primary
 * "Borrow" button that collects the book (not in the prototype).
 */
const ReservationCard = ({ reservation }) => {
  const { book } = reservation;
  const daysLeft = getReservationDaysLeft(reservation);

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
          {book.author} · reserved{' '}
          <time
            dateTime={reservation.dateReserved}
            title={formatDateTime(reservation.dateReserved)}
          >
            {formatDate(reservation.dateReserved)}
          </time>
        </p>
      </div>

      <div className="flex-[0_1_220px]">
        <span className="inline-flex rounded-full bg-info-soft px-2.5 py-0.5 text-[13px] font-semibold text-info">
          Ready to collect
        </span>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Collect by{' '}
          <time dateTime={reservation.expiresAt} title={formatDateTime(reservation.expiresAt)}>
            {formatDate(reservation.expiresAt)}
          </time>{' '}
          ({pluralizeDays(daysLeft)} left)
        </p>
      </div>

      <div className="flex gap-2">
        <CancelReservationDialog reservation={reservation}>
          <Button
            size="lg"
            variant="outline"
            className="text-destructive hover:text-destructive"
            aria-label={`Cancel reservation of ${book.title}`}
          >
            Cancel reservation
          </Button>
        </CancelReservationDialog>
        <CollectReservationButton reservation={reservation} />
      </div>
    </article>
  );
};

/** A `ReservationCard`-shaped placeholder while the reservations load. */
export const ReservationCardSkeleton = () => (
  <div aria-hidden="true" className={CARD_CLASS}>
    <Skeleton className="h-15 w-11 flex-none rounded-sm" />
    <div className="flex-[1_1_240px] space-y-2">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-4 w-64" />
    </div>
    <div className="flex-[0_1_220px] space-y-2">
      <Skeleton className="h-5 w-28 rounded-full" />
      <Skeleton className="h-4 w-44" />
    </div>
    <div className="flex gap-2">
      <Skeleton className="h-10 w-40 rounded-md" />
      <Skeleton className="h-10 w-20 rounded-md" />
    </div>
  </div>
);

export default ReservationCard;
