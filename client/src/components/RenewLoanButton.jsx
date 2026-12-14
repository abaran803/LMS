import { useId } from 'react';
import { toast } from 'sonner';

import { LOAN_RULES } from '@constants/loan.js';
import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@core/ui/tooltip.jsx';
import { useRenewLoan } from '@hooks/useRenewLoan.js';
import ApiError from '@services/ApiError.js';
import { formatDate } from '@utils/date.js';
import { getLoanStatus } from '@utils/loan.js';

const MAXED_HINT = `All ${LOAN_RULES.MAX_RENEWALS} renewals used`;
const OVERDUE_HINT = 'Overdue loans can’t be renewed. Return it instead';

/**
 * The outline "Renew" button on a `LoanCard`. One click renews the loan (no confirmation), with a
 * spinner while the request runs, then toasts "Renewed “<title>”. Due back on <date>."; an error
 * toasts the message. A loan the server would refuse (all renewals used, or overdue) gets the
 * button disabled, with the reason in a tooltip.
 */
const RenewLoanButton = ({ loan }) => {
  const hintId = useId();
  const { mutate: renewLoan, isPending } = useRenewLoan();
  const { title } = loan.book;
  const { isOverdue } = getLoanStatus(loan);

  const getBlockedHint = () => {
    if (loan.renewalCount >= LOAN_RULES.MAX_RENEWALS) return MAXED_HINT;
    if (isOverdue) return OVERDUE_HINT;
    return null;
  };
  const blockedHint = getBlockedHint();

  const onRenew = () => {
    renewLoan(loan.id, {
      onSuccess: (renewed) => {
        toast.success(`Renewed “${title}”. Due back on ${formatDate(renewed.dueAt)}.`);
      },
      onError: (error) => {
        toast.error(ApiError.from(error).message);
      },
    });
  };

  if (blockedHint) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A disabled button gets no pointer events, so the wrapper carries the tooltip. */}
          <span tabIndex={0} className="inline-flex rounded-md">
            <Button size="lg" variant="outline" disabled aria-describedby={hintId}>
              Renew
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent id={hintId}>{blockedHint}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      size="lg"
      variant="outline"
      disabled={isPending}
      aria-label={`Renew ${title}`}
      onClick={onRenew}
    >
      {isPending && <Spinner />}
      Renew
    </Button>
  );
};

export default RenewLoanButton;
