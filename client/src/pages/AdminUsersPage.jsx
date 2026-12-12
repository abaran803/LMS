import { useEffect } from 'react';
import { SearchXIcon, UsersIcon } from 'lucide-react';

import CreateUserDialog from '@components/CreateUserDialog.jsx';
import UserListToolbar from '@components/UserListToolbar.jsx';
import UsersTable from '@components/UsersTable.jsx';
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
import { useUserListParams } from '@hooks/useUserListParams.js';
import { useUsers } from '@hooks/useUsers.js';

const NO_FILTERS = Object.freeze({ search: '', accountType: undefined, isActive: undefined });

const AdminUsersPage = () => {
  const { params, setParams } = useUserListParams();
  const { data, error, isError, isPlaceholderData, refetch } = useUsers(params);

  const hasFilters = Boolean(params.search) || params.accountType || params.isActive !== undefined;
  const totalPages = data?.meta.totalPages ?? 0;

  // A page past the end (an old link, or the last user on it was removed): go to the last one.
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
            <EmptyTitle>No users match</EmptyTitle>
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
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>No users yet</EmptyTitle>
            <EmptyDescription>
              Members appear here once they register or you add them.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }

    return (
      <>
        <UsersTable
          users={data?.users}
          sortBy={params.sortBy}
          sortOrder={params.sortOrder}
          onSort={(sortBy, sortOrder) => setParams({ sortBy, sortOrder })}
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
          <h1 className="text-2xl font-semibold">Manage users</h1>
          <p className="text-muted-foreground">Members and admins of the library.</p>
        </div>
        <CreateUserDialog />
      </div>

      <UserListToolbar params={params} setParams={setParams} />

      {renderContent()}
    </div>
  );
};

export default AdminUsersPage;
