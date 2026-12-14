import { toast } from 'sonner';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { LOAN_RULES } from '@constants/loan.js';
import { RESERVATION_RULES } from '@constants/reservation.js';
import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useBorrowBook } from '@hooks/useBorrowBook.js';
import { useReserveBook } from '@hooks/useReserveBook.js';
import ApiError from '@services/ApiError.js';
import { formatDate } from '@utils/date.js';

const UNAVAILABLE_HINT = 'This book is lent out or reserved. You can borrow it once it’s back.';

const Notice = ({ children }) => (
  <p role="alert" className="rounded-md bg-warning-soft px-3.5 py-2.5 text-warning">
    {children}
  </p>
);

/** The 409 among `errors` (the server's refusal, whose message says why), else `null`. */
const findRefusal = (...errors) =>
  errors
    .map((error) => error && ApiError.from(error))
    .find((e) => e?.code === ERROR_CODES.CONFLICT) ?? null;

/**
 * The book page's borrow card, as in the prototype: a primary "Borrow for 15 days" button, an
 * outline "Reserve" button, a warning box and the library's rules. One click each, no confirm. On
 * success each toasts and calls `onBorrowed(loan)` / `onReserved(reservation)`. A refusal (409,
 * e.g. unpaid fines or the limit) shows the server's message in the warning box until the next
 * try; other errors toast. An unavailable book disables both and says why, unless this user has
 * reserved it (`isReservedByMe`, from their reservations, or just reserved here): then Borrow
 * stays on so they can collect it. Key it by the book's id so its state doesn't carry over to
 * another book.
 */
const BorrowBookCard = ({ book, isReservedByMe = false, onBorrowed, onReserved }) => {
  const borrow = useBorrowBook();
  const reserve = useReserveBook();
  const isBorrowed = borrow.isSuccess;
  const isReserved = (reserve.isSuccess || isReservedByMe) && !isBorrowed;
  const isPending = borrow.isPending || reserve.isPending;
  const refusal = findRefusal(borrow.error, reserve.error);

  const toastUnlessRefused = (error) => {
    const apiError = ApiError.from(error);
    if (apiError.code !== ERROR_CODES.CONFLICT) toast.error(apiError.message);
  };

  const onBorrow = () => {
    reserve.reset();
    borrow.mutate(book.id, {
      onSuccess: (loan) => {
        toast.success(`Borrowed “${book.title}”. Due back on ${formatDate(loan.dueAt)}.`);
        onBorrowed?.(loan);
      },
      onError: toastUnlessRefused,
    });
  };

  const onReserve = () => {
    borrow.reset();
    reserve.mutate(book.id, {
      onSuccess: (reservation) => {
        toast.success(
          `Reserved “${book.title}”. Collect it by ${formatDate(reservation.expiresAt)}.`,
        );
        onReserved?.(reservation);
      },
      onError: toastUnlessRefused,
    });
  };

  const renderNotice = () => {
    if (refusal) return <Notice>{refusal.message}</Notice>;
    if (!book.isAvailable && !isBorrowed && !isReserved) return <Notice>{UNAVAILABLE_HINT}</Notice>;
    return null;
  };

  return (
    <section
      aria-label="Borrow or reserve this book"
      className="flex flex-col gap-3.5 rounded-xl border bg-card p-5 shadow-xs"
    >
      <div className="flex flex-wrap gap-2.5">
        <Button
          size="lg"
          className="px-5"
          disabled={(!book.isAvailable && !isReserved) || isBorrowed || isPending}
          onClick={onBorrow}
        >
          {borrow.isPending && <Spinner />}
          Borrow for {LOAN_RULES.LOAN_PERIOD_DAYS} days
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="px-5"
          disabled={!book.isAvailable || isBorrowed || isReserved || isPending}
          onClick={onReserve}
        >
          {reserve.isPending && <Spinner />}
          Reserve
        </Button>
      </div>
      {renderNotice()}
      <p className="text-[13px] text-muted-foreground">
        You can hold up to {LOAN_RULES.MAX_OPEN_LOANS} books at a time. Loans can be renewed up to{' '}
        {LOAN_RULES.MAX_RENEWALS} times. Late returns cost Rs {LOAN_RULES.FINE_PER_DAY} a day. A
        reservation is kept for {RESERVATION_RULES.HOLD_PERIOD_DAYS} days.
      </p>
    </section>
  );
};

export default BorrowBookCard;
