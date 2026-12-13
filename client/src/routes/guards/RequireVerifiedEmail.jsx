import { Navigate, Outlet } from 'react-router';

import { ROUTES } from '@constants/routes.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';

// Goes inside RequireAuth. Unverified users go to the verify-email page.
export default function RequireVerifiedEmail() {
  const user = useCurrentUser();

  if (!user?.emailVerifiedAt) {
    return <Navigate to={ROUTES.VERIFY_EMAIL} replace />;
  }
  return <Outlet />;
}
