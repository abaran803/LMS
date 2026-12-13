import { useEffect } from 'react';
import { LibraryIcon, SearchXIcon } from 'lucide-react';

import AdminBooksTable from '@components/AdminBooksTable.jsx';
import BookListToolbar from '@components/BookListToolbar.jsx';
import CreateBookDialog from '@components/CreateBookDialog.jsx';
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
import { useBookListParams } from '@hooks/useBookListParams.js';
import { useBooks } from '@hooks/useBooks.js';
import { adminBookListParamsSchema } from '@schemas/bookSchemas.js';

const AdminBooksPage = () => {
  const { params, setParams } = useBookListParams(adminBookListParamsSchema);
  const { data, error, isError, isPlaceholderData, refetch } = useBooks(params);

  const totalPages = data?.meta.totalPages ?? 0;

  // A page past the end (an old link, or the last book on it was removed): go to the last one.
  useEffect(() => {
    if (!isPlaceholderData && totalPages > 0 && params.page > totalPages) {
      setParams({ page: totalPages }, { replace: true });
    }
  }, [isPlaceholderData, totalPages, params.page, setParams]);

  const renderContent = () => {
    if (isError && (!data || isPlaceholderData))
      return <ErrorState error={error} onRetry={refetch} />;

    if (data?.meta.total === 0) {
      return params.search ? (
        <Empty className="rounded-xl border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No books match</EmptyTitle>
            <EmptyDescription>Try another title, author or ISBN.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => setParams({ search: '' })}>
              Clear search
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <Empty className="rounded-xl border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LibraryIcon />
            </EmptyMedia>
            <EmptyTitle>No books yet</EmptyTitle>
            <EmptyDescription>Add the first book to start the catalogue.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }

    return (
      <>
        <AdminBooksTable
          books={data?.books}
          isStale={isPlaceholderData}
          skeletonRows={Math.min(params.limit, 10)}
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
    <div className="max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 basis-72 space-y-1">
          <h1 className="text-2xl font-semibold">Manage books</h1>
          <p className="text-muted-foreground">Add, edit and remove books in the catalogue.</p>
        </div>
        <CreateBookDialog />
      </div>

      <BookListToolbar params={params} setParams={setParams} />

      {renderContent()}
    </div>
  );
};

export default AdminBooksPage;
