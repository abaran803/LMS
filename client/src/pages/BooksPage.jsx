import { useEffect } from 'react';
import { LibraryIcon, SearchXIcon } from 'lucide-react';

import BookListToolbar from '@components/BookListToolbar.jsx';
import CatalogueTable from '@components/CatalogueTable.jsx';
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

const NO_FILTERS = Object.freeze({ search: '', genre: undefined, isAvailable: undefined });

const BooksPage = () => {
  const { params, setParams } = useBookListParams();
  const { data, error, isError, isPlaceholderData, refetch } = useBooks(params);

  const hasFilters = Boolean(params.search) || params.genre || params.isAvailable !== undefined;
  const totalPages = data?.meta.totalPages ?? 0;

  // A page past the end (an old link, or books were removed): go to the last one.
  useEffect(() => {
    if (!isPlaceholderData && totalPages > 0 && params.page > totalPages) {
      setParams({ page: totalPages }, { replace: true });
    }
  }, [isPlaceholderData, totalPages, params.page, setParams]);

  const renderContent = () => {
    if (isError && (!data || isPlaceholderData))
      return <ErrorState error={error} onRetry={refetch} />;

    if (data?.meta.total === 0) {
      return hasFilters ? (
        <Empty className="rounded-xl border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No books match</EmptyTitle>
            <EmptyDescription>Try another search or change the filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => setParams(NO_FILTERS)}>
              Clear filters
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
            <EmptyDescription>The catalogue is empty. Check back soon.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }

    return (
      <>
        <CatalogueTable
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
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Catalogue</h1>
        <p className="text-muted-foreground">Find a book to borrow or reserve.</p>
      </div>

      <BookListToolbar params={params} setParams={setParams} withFilters />

      {renderContent()}
    </div>
  );
};

export default BooksPage;
