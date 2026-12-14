import { BookXIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import BookDetails, { BookDetailsSkeleton } from '@components/BookDetails.jsx';
import BorrowBookCard from '@components/BorrowBookCard.jsx';
import BorrowedBanner from '@components/BorrowedBanner.jsx';
import DeleteBookDialog from '@components/DeleteBookDialog.jsx';
import EditBookDialog from '@components/EditBookDialog.jsx';
import ReservedBanner from '@components/ReservedBanner.jsx';
import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { ROUTES } from '@constants/routes.js';
import ErrorState from '@core/ErrorState.jsx';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@core/ui/breadcrumb.jsx';
import { Button } from '@core/ui/button.jsx';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';
import { useBook } from '@hooks/useBook.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { bookIdSchema } from '@schemas/bookSchemas.js';

const BookNotFound = () => (
  <Empty className="rounded-xl border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <BookXIcon />
      </EmptyMedia>
      <EmptyTitle>Book not found</EmptyTitle>
      <EmptyDescription>
        This book doesn’t exist or has been removed from the catalogue.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button asChild variant="outline">
        <Link to={ROUTES.BOOKS}>Back to catalogue</Link>
      </Button>
    </EmptyContent>
  </Empty>
);

// `/books/:bookId`: one book. An id that isn't a UUID is "not found" without a request; so is a
// 404, even on a background refetch (the book was deleted meanwhile). Admins get "Edit" and
// "Delete" buttons right of the breadcrumb once the book is shown; deleting goes to the admin
// book list. Everyone gets the borrow card (Borrow and Reserve); after borrowing, a banner above
// the book gives the due date, after reserving the collect-by date (only on that book's page: the
// page stays mounted when moving to another book). Borrowing a book just reserved (collecting it)
// replaces the reserved banner with the borrowed one.
const BookDetailPage = () => {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [loan, setLoan] = useState(null);
  const [reservation, setReservation] = useState(null);
  const isValidId = bookIdSchema.safeParse(bookId).success;
  const { data: book, error, isError, refetch } = useBook(bookId, { enabled: isValidId });
  const isNotFound = !isValidId || error?.code === ERROR_CODES.NOT_FOUND;
  const isAdmin = useCurrentUser()?.accountType === ACCOUNT_TYPES.ADMIN;
  const isShown = book && !isNotFound;

  const renderContent = () => {
    if (isNotFound) return <BookNotFound />;
    if (isError && !book) return <ErrorState error={error} onRetry={refetch} />;
    if (!book) return <BookDetailsSkeleton />;
    return (
      <BookDetails book={book}>
        <BorrowBookCard
          key={book.id}
          book={book}
          onBorrowed={(newLoan) => {
            setLoan(newLoan);
            setReservation(null);
          }}
          onReserved={setReservation}
        />
      </BookDetails>
    );
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb className="min-w-0">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={ROUTES.BOOKS}>Catalogue</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {isShown && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate">{book.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>

        {isAdmin && isShown && (
          <div className="flex gap-2">
            <EditBookDialog book={book}>
              <Button variant="outline">
                <PencilIcon />
                Edit
              </Button>
            </EditBookDialog>
            <DeleteBookDialog
              book={book}
              onDeleted={() => navigate(ROUTES.ADMIN_BOOKS, { replace: true })}
            >
              <Button variant="destructive">
                <Trash2Icon />
                Delete
              </Button>
            </DeleteBookDialog>
          </div>
        )}
      </div>

      {isShown && loan?.bookId === book.id && <BorrowedBanner loan={loan} />}
      {isShown && reservation?.book.id === book.id && <ReservedBanner reservation={reservation} />}
      {renderContent()}
    </div>
  );
};

export default BookDetailPage;
