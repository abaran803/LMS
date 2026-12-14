import { toast } from 'sonner';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { LOAN_RULES } from '@constants/loan.js';
import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useBorrowBook } from '@hooks/useBorrowBook.js';
import ApiError from '@services/ApiError.js';
import { formatDate } from '@utils/date.js';

const UNAVAILABLE_HINT = 'This book is lent out or reserved. You can borrow it once it’s back.';

const Notice = ({ children }) => (
  <p role="alert" className="rounded-md bg-warning-soft px-3.5 py-2.5 text-warning">
    {children}
  </p>
);

/**
 * The book page's borrow card, as in the prototype (without Reserve, which comes with module E):
 * a "Borrow for 15 days" button, a warning box and the library's rules. One click borrows; on
 * success it toasts the due date and calls `onBorrowed(loan)`. A refusal (409, e.g. unpaid fines
 * or the loan limit) shows the server's message in the warning box until the next try; other
 * errors toast. An unavailable book disables the button and says why. Key it by the book's id so
 * its state doesn't carry over to another book.
 */
const BorrowBookCard = ({ book, onBorrowed }) => {
  const { mutate: borrowBook, isPending, isSuccess, error } = useBorrowBook();
  const refusal = error && ApiError.from(error).code === ERROR_CODES.CONFLICT ? error : null;

  const onBorrow = () => {
    borrowBook(book.id, {
      onSuccess: (loan) => {
        toast.success(`Borrowed “${book.title}”. Due back on ${formatDate(loan.dueAt)}.`);
        onBorrowed?.(loan);
      },
      onError: (borrowError) => {
        const apiError = ApiError.from(borrowError);
        if (apiError.code !== ERROR_CODES.CONFLICT) toast.error(apiError.message);
      },
    });
  };

  const renderNotice = () => {
    if (refusal) return <Notice>{ApiError.from(refusal).message}</Notice>;
    if (!book.isAvailable && !isSuccess) return <Notice>{UNAVAILABLE_HINT}</Notice>;
    return null;
  };

  return (
    <section
      aria-label="Borrow this book"
      className="flex flex-col gap-3.5 rounded-xl border bg-card p-5 shadow-xs"
    >
      <div>
        <Button
          size="lg"
          className="px-5"
          disabled={!book.isAvailable || isPending}
          onClick={onBorrow}
        >
          {isPending && <Spinner />}
          Borrow for {LOAN_RULES.LOAN_PERIOD_DAYS} days
        </Button>
      </div>
      {renderNotice()}
      <p className="text-[13px] text-muted-foreground">
        You can hold up to {LOAN_RULES.MAX_OPEN_LOANS} books at a time. Loans can be renewed up to{' '}
        {LOAN_RULES.MAX_RENEWALS} times. Late returns cost Rs {LOAN_RULES.FINE_PER_DAY} a day.
      </p>
    </section>
  );
};

export default BorrowBookCard;
