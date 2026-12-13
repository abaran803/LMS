import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router';

import config from '@config/index.js';
import NavProgress from '@core/NavProgress.jsx';

// Dev only, and only when dev accounts are configured; loaded on demand, so the app's own
// bundle doesn't carry it.
const DevSignInTab =
  config.devAccounts.length > 0 ? lazy(() => import('@components/DevSignInTab.jsx')) : null;

// The root route's element: whatever every screen shares, then the matched layout.
const RootLayout = () => (
  <>
    <NavProgress />
    <Outlet />
    {DevSignInTab && (
      <Suspense fallback={null}>
        <DevSignInTab />
      </Suspense>
    )}
  </>
);

export default RootLayout;
