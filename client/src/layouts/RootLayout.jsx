import { Outlet } from 'react-router';

import NavProgress from '@core/NavProgress.jsx';

// The root route's element: whatever every screen shares, then the matched layout.
const RootLayout = () => (
  <>
    <NavProgress />
    <Outlet />
  </>
);

export default RootLayout;
