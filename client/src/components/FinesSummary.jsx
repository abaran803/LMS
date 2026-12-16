import PayFinesDialog from '@components/PayFinesDialog.jsx';
import { FINE_STATUSES } from '@constants/loan.js';
import ErrorState from '@core/ErrorState.jsx';
import { Skeleton } from '@core/ui/skeleton.jsx';
import { useFines } from '@hooks/useFines.js';
import { cn } from '@utils/cn.js';
import { formatRupees, getDaysLate, pluralizeDays } from '@utils/loan.js';

// Unpaid fines shown as lines. Users with unpaid fines can't borrow, so there are only ever a few.
const UNPAID_FINES_PARAMS = Object.freeze({ status: FINE_STATUSES.UNPAID, limit: 10 });

const CARD_CLASS =
  'flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border bg-card px-6 py-5 shadow-xs';

/** One "<title> · N days late … Rs X" line. */
const FineLine = ({ title, detail, amount }) => (
  <li className="flex justify-between gap-4">
    <span className="min-w-0 truncate" title={title}>
      {title} · {detail}
    </span>
    <strong className="flex-none">{formatRupees(amount)}</strong>
  </li>
);

/** The headline under the total: what's still growing, or that nothing is owed. */
const getNote = ({ unpaidTotal, accruingTotal, accruing }) => {
  const hasAccruing = Number(accruingTotal) > 0;
  if (!hasAccruing) {
    return Number(unpaidTotal) > 0 ? 'Pay it to borrow books again.' : 'You’re all paid up.';
  }
  const books =
    accruing.length === 1
      ? `${accruing[0].loan.book.title} is overdue`
      : `${accruing.length} books are overdue`;
  return `Plus about ${formatRupees(accruingTotal)} still growing: ${books}. It’s charged when you return ${accruing.length === 1 ? 'it' : 'them'}.`;
};

/**
 * The "Unpaid fines" card at the top of `/history`, as in the prototype: the unpaid total (from
 * `GET /loans/fines?status=unpaid`'s `meta.summary`), a note on overdue books still out (their
 * fine grows until they come back, so it isn't charged yet), one line per unpaid fine and per
 * overdue loan, and the Pay button (`PayFinesDialog`) while something is unpaid.
 */
const FinesSummary = () => {
  const { data, error, isError, refetch } = useFines(UNPAID_FINES_PARAMS);

  if (isError && !data) {
    return (
      <section aria-label="Unpaid fines" className="rounded-xl border bg-card shadow-xs">
        <ErrorState error={error} onRetry={refetch} />
      </section>
    );
  }
  if (!data) return <FinesSummarySkeleton />;

  const { fines, meta } = data;
  const { summary } = meta;
  const hasUnpaid = Number(summary.unpaidTotal) > 0;
  const hasLines = fines.length > 0 || summary.accruing.length > 0;
  const moreFines = summary.unpaidCount - fines.length;

  return (
    <section aria-labelledby="unpaid-fines-heading" className={CARD_CLASS}>
      <div className="flex-[1_1_220px]">
        <h2
          id="unpaid-fines-heading"
          className="font-sans text-sm font-normal text-muted-foreground"
        >
          Unpaid fines
        </h2>
        <p
          className={cn(
            'font-heading text-4xl font-bold',
            hasUnpaid ? 'text-destructive' : 'text-foreground',
          )}
        >
          {formatRupees(summary.unpaidTotal)}
        </p>
        <p className="text-[13px] text-muted-foreground">{getNote(summary)}</p>
      </div>

      {hasLines && (
        <ul className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
          {fines.map((fine) => (
            <FineLine
              key={fine.id}
              title={fine.loan.book.title}
              detail={`${pluralizeDays(getDaysLate(fine.loan.dueAt, fine.loan.returnedAt))} late`}
              amount={fine.amount}
            />
          ))}
          {moreFines > 0 && (
            <li className="text-muted-foreground">
              and {moreFines} more unpaid {moreFines === 1 ? 'fine' : 'fines'}
            </li>
          )}
          {summary.accruing.map(({ loan, amount }) => (
            <FineLine
              key={loan.id}
              title={loan.book.title}
              detail={`${pluralizeDays(getDaysLate(loan.dueAt))} late, still out`}
              amount={amount}
            />
          ))}
        </ul>
      )}

      {hasUnpaid && <PayFinesDialog total={summary.unpaidTotal} />}
    </section>
  );
};

/** A `FinesSummary`-shaped placeholder while the fines load. */
export const FinesSummarySkeleton = () => (
  <div aria-hidden="true" className={CARD_CLASS}>
    <div className="flex-[1_1_220px] space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-3.5 w-56" />
    </div>
    <div className="flex-[1_1_260px] space-y-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  </div>
);

export default FinesSummary;
