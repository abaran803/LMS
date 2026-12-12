import { ArrowLeftIcon, UserXIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';

import DeleteUserDialog from '@components/DeleteUserDialog.jsx';
import EditUserDialog from '@components/EditUserDialog.jsx';
import UserDetails, { UserDetailsSkeleton } from '@components/UserDetails.jsx';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { ROUTES } from '@constants/routes.js';
import ErrorState from '@core/ErrorState.jsx';
import { Button } from '@core/ui/button.jsx';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';
import { useUser } from '@hooks/useUser.js';
import { userIdSchema } from '@schemas/userSchemas.js';

const UserNotFound = () => (
  <Empty className="rounded-xl border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <UserXIcon />
      </EmptyMedia>
      <EmptyTitle>User not found</EmptyTitle>
      <EmptyDescription>This user doesn’t exist or has been deleted.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button asChild variant="outline">
        <Link to={ROUTES.ADMIN_USERS}>Back to users</Link>
      </Button>
    </EmptyContent>
  </Empty>
);

// `/admin/users/:userId`: one user's details. An id that isn't a UUID is "not found" without a
// request; so is a 404, even on a background refetch (the user was deleted meanwhile).
const AdminUserPage = () => {
  const { userId } = useParams();
  const isValidId = userIdSchema.safeParse(userId).success;
  const { data: user, error, isError, refetch } = useUser(userId, { enabled: isValidId });

  const renderContent = () => {
    if (!isValidId || error?.code === ERROR_CODES.NOT_FOUND) return <UserNotFound />;
    if (isError && !user) return <ErrorState error={error} onRetry={refetch} />;
    if (!user) return <UserDetailsSkeleton />;
    return (
      <UserDetails
        user={user}
        actions={
          <div className="flex gap-2">
            <EditUserDialog user={user} />
            <DeleteUserDialog user={user} />
          </div>
        }
      />
    );
  };

  return (
    <div className="max-w-5xl space-y-5">
      <Link
        to={ROUTES.ADMIN_USERS}
        className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" />
        All users
      </Link>

      {renderContent()}
    </div>
  );
};

export default AdminUserPage;
