import { useEffect } from 'react';
import { HistoryIcon, SearchXIcon } from 'lucide-react';
import { Link } from 'react-router';

import FinesSummary from '@components/FinesSummary.jsx';
import LoanHistoryFilter from '@components/LoanHistoryFilter.jsx';
import LoanHistoryTable from '@components/LoanHistoryTable.jsx';
import { LOAN_HISTORY_STATUSES } from '@constants/loan.js';
import { ROUTES } from '@constants/routes.js';
import ErrorState from '@core/ErrorState.jsx';
import TablePagination from '@core/TablePagination.jsx';
import { Button } from '@core/ui/button.jsx';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';
import { useLoanHistory } from '@hooks/useLoanHistory.js';
import { useLoanHistoryParams } from '@hooks/useLoanHistoryParams.js';

// `/history`, as in the prototype: the "Unpaid fines" card (with Pay), then the borrowing history
// table with an All / On loan / Returned filter and pagination. The two load, fail and retry on
// their own.
const HistoryPage = () => {
  const { params, setParams } = useLoanHistoryParams();
  const { data, error, isError, isPlaceholderData, refetch } = useLoanHistory(params);

  const totalPages = data?.meta.totalPages ?? 0;

  // A page past the end (an old link): go to the last one.
  useEffect(() => {
    if (!isPlaceholderData && totalPages > 0 && params.page > totalPages) {
      setParams({ page: totalPages }, { replace: true });
    }
  }, [isPlaceholderData, totalPages, params.page, setParams]);

  const renderHistory = () => {
    if (isError && (!data || isPlaceholderData))
      return <ErrorState error={error} onRetry={refetch} />;

    if (data?.meta.total === 0) {
      return params.status ? (
        <Empty className="rounded-xl border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>
              {params.status === LOAN_HISTORY_STATUSES.OPEN
                ? 'Nothing on loan'
                : 'Nothing returned yet'}
            </EmptyTitle>
            <EmptyDescription>Try another filter.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => setParams({ status: undefined })}>
              Show all
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <Empty className="rounded-xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HistoryIcon />
            </EmptyMedia>
            <EmptyTitle>No borrowing history yet</EmptyTitle>
            <EmptyDescription>
              Every book you borrow shows up here, returned or not.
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

    return (
      <>
        <LoanHistoryTable
          loans={data?.loans}
          isStale={isPlaceholderData}
          skeletonRows={Math.min(params.limit, 6)}
        />
        {data && (
          <TablePagination
            page={params.page}
            limit={params.limit}
            total={data.meta.total}
            totalPages={totalPages}
            onPageChange={(page) => setParams({ page })}
            onLimitChange={(limit) => setParams({ limit })}
          />
        )}
      </>
    );
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">History &amp; fines</h1>
        <p className="text-muted-foreground">Everything you’ve borrowed, and what you owe.</p>
      </div>

      <FinesSummary />

      <section aria-labelledby="history-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="history-heading" className="flex-1 text-lg font-semibold">
            Borrowing history
          </h2>
          <LoanHistoryFilter status={params.status} onChange={(status) => setParams({ status })} />
        </div>
        {renderHistory()}
      </section>
    </div>
  );
};

export default HistoryPage;
