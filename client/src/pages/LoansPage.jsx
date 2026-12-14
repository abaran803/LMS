import { BookOpenIcon } from 'lucide-react';
import { Link } from 'react-router';

import LoanCard, { LoanCardSkeleton } from '@components/LoanCard.jsx';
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

const SKELETON_CARDS = 2;

// `/loans`: the signed-in user's open loans, as in the prototype's "On loan" section (the stat
// tiles and reservations come with later modules), each with Renew and Return buttons.
const LoansPage = () => {
  const { data: loans, error, isError, refetch } = useMyLoans();

  const renderLoans = () => {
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

  return (
    <div className="max-w-6xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">My loans</h1>
        <p className="text-muted-foreground">Books you have out.</p>
      </div>

      <section aria-labelledby="on-loan-heading" className="flex flex-col gap-3">
        <h2 id="on-loan-heading" className="text-lg font-semibold">
          On loan
        </h2>
        {renderLoans()}
      </section>
    </div>
  );
};

export default LoansPage;
