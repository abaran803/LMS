import { toast } from 'sonner';

import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useBorrowBook } from '@hooks/useBorrowBook.js';
import ApiError from '@services/ApiError.js';
import { formatDate } from '@utils/date.js';

/**
 * The primary "Borrow" button on a `ReservationCard`: one click (no confirmation) borrows the
 * reserved book, which collects the reservation, with a spinner while the request runs. On
 * success it toasts "Borrowed “<title>”. Due back on <date>." and the card moves to "On loan";
 * an error (e.g. a 409 for unpaid fines or an overdue book) toasts the message.
 */
const CollectReservationButton = ({ reservation }) => {
  const { mutate: borrowBook, isPending } = useBorrowBook();
  const { book } = reservation;

  const onBorrow = () => {
    borrowBook(book.id, {
      onSuccess: (loan) => {
        toast.success(`Borrowed “${book.title}”. Due back on ${formatDate(loan.dueAt)}.`);
      },
      onError: (error) => {
        toast.error(ApiError.from(error).message);
      },
    });
  };

  return (
    <Button size="lg" disabled={isPending} aria-label={`Borrow ${book.title}`} onClick={onBorrow}>
      {isPending && <Spinner />}
      Borrow
    </Button>
  );
};

export default CollectReservationButton;
