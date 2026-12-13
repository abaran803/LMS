import { Navigate, Outlet } from 'react-router';

import { ROUTES } from '@constants/routes.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';

// Around the signed-out-only pages (login, register, forgot password). A signed-in user goes home.
const RequireGuest = () => {
  const user = useCurrentUser();

  if (user) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  return <Outlet />;
};

export default RequireGuest;
