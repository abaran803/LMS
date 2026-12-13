import { BookXIcon, PencilIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';

import BookDetails, { BookDetailsSkeleton } from '@components/BookDetails.jsx';
import EditBookDialog from '@components/EditBookDialog.jsx';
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
// 404, even on a background refetch (the book was deleted meanwhile). Admins get an "Edit"
// button right of the breadcrumb once the book is shown.
const BookDetailPage = () => {
  const { bookId } = useParams();
  const isValidId = bookIdSchema.safeParse(bookId).success;
  const { data: book, error, isError, refetch } = useBook(bookId, { enabled: isValidId });
  const isNotFound = !isValidId || error?.code === ERROR_CODES.NOT_FOUND;
  const isAdmin = useCurrentUser()?.accountType === ACCOUNT_TYPES.ADMIN;
  const isShown = book && !isNotFound;

  const renderContent = () => {
    if (isNotFound) return <BookNotFound />;
    if (isError && !book) return <ErrorState error={error} onRetry={refetch} />;
    if (!book) return <BookDetailsSkeleton />;
    return <BookDetails book={book} />;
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
          <EditBookDialog book={book}>
            <Button variant="outline">
              <PencilIcon />
              Edit
            </Button>
          </EditBookDialog>
        )}
      </div>

      {renderContent()}
    </div>
  );
};

export default BookDetailPage;
