import { Navigate, Outlet, useLocation } from 'react-router';

import { ROUTES } from '@constants/routes.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';

// Signed-out users go to login; `state.from` lets login send them back afterwards.
export default function RequireAuth() {
  const user = useCurrentUser();
  const location = useLocation();

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }
  return <Outlet />;
}
