import { Navigate, Outlet } from 'react-router';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { ROUTES } from '@constants/routes.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';

// Goes inside RequireAuth. Non-admins go home; the server still enforces admin-only access.
export default function RequireAdmin() {
  const user = useCurrentUser();

  if (user?.accountType !== ACCOUNT_TYPES.ADMIN) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  return <Outlet />;
}
