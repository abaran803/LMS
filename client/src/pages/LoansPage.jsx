import { BookmarkIcon, BookOpenIcon } from 'lucide-react';
import { Link } from 'react-router';

import LoanCard, { LoanCardSkeleton } from '@components/LoanCard.jsx';
import ReservationCard, { ReservationCardSkeleton } from '@components/ReservationCard.jsx';
import { RESERVATION_RULES } from '@constants/reservation.js';
import { ROUTES } from '@constants/routes.js';
import ErrorState from '@core/ErrorState.jsx';
import { Button } from '@core/ui/button.jsx';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';
import { useMyLoans } from '@hooks/useMyLoans.js';
import { useMyReservations } from '@hooks/useMyReservations.js';

const SKELETON_CARDS = 2;

// `/loans`: the signed-in user's open loans and active reservations, as in the prototype's "On
// loan" and "Reservations" sections (the stat tiles come with later modules). Each loan has Renew
// and Return buttons, each reservation a Cancel button. The two sections load, fail and retry on
// their own.
const LoansPage = () => {
  const loansQuery = useMyLoans();
  const reservationsQuery = useMyReservations();

  const renderLoans = () => {
    const { data: loans, error, isError, refetch } = loansQuery;
    if (isError && !loans) return <ErrorState error={error} onRetry={refetch} />;
    if (!loans) {
      return Array.from({ length: SKELETON_CARDS }, (_, index) => <LoanCardSkeleton key={index} />);
    }
    if (loans.length === 0) {
      return (
        <Empty className="rounded-xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenIcon />
            </EmptyMedia>
            <EmptyTitle>Nothing on loan</EmptyTitle>
            <EmptyDescription>
              Books you borrow show up here until you return them.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild variant="outline">
              <Link to={ROUTES.BOOKS}>Browse the catalogue</Link>
            </Button>
          </EmptyContent>
        </Empty>
      );
    }
    return loans.map((loan) => <LoanCard key={loan.id} loan={loan} />);
  };

  const renderReservations = () => {
    const { data: reservations, error, isError, refetch } = reservationsQuery;
    if (isError && !reservations) return <ErrorState error={error} onRetry={refetch} />;
    if (!reservations) return <ReservationCardSkeleton />;
    if (reservations.length === 0) {
      return (
        <Empty className="rounded-xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkIcon />
            </EmptyMedia>
            <EmptyTitle>No reservations</EmptyTitle>
            <EmptyDescription>
              Reserve an available book from its page to set it aside for{' '}
              {RESERVATION_RULES.HOLD_PERIOD_DAYS} days.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return reservations.map((reservation) => (
      <ReservationCard key={reservation.id} reservation={reservation} />
    ));
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">My loans</h1>
        <p className="text-muted-foreground">Books you have out, and books set aside for you.</p>
      </div>

      <section aria-labelledby="on-loan-heading" className="flex flex-col gap-3">
        <h2 id="on-loan-heading" className="text-lg font-semibold">
          On loan
        </h2>
        {renderLoans()}
      </section>

      <section aria-labelledby="reservations-heading" className="flex flex-col gap-3">
        <h2 id="reservations-heading" className="text-lg font-semibold">
          Reservations
        </h2>
        {renderReservations()}
      </section>
    </div>
  );
};

export default LoansPage;
