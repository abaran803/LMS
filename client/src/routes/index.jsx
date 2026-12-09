import { createBrowserRouter, Navigate } from 'react-router';

import { ROUTES } from '@constants/routes.js';
import AppLayout from '@layouts/AppLayout.jsx';
import AuthLayout from '@layouts/AuthLayout.jsx';
import NotFoundPage from '@pages/NotFoundPage.jsx';
import RequireAdmin from '@routes/guards/RequireAdmin.jsx';
import RequireAuth from '@routes/guards/RequireAuth.jsx';
import RequireVerifiedEmail from '@routes/guards/RequireVerifiedEmail.jsx';

// Each page is its own chunk, loaded when its route is first visited. A page file
// default-exports its component.
const lazyPage = (load) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    // Shown while the first route's chunk loads. Empty for now: step 18 adds loading states.
    hydrateFallbackElement: <></>,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, lazy: lazyPage(() => import('@pages/LoginPage.jsx')) },
          { path: ROUTES.REGISTER, lazy: lazyPage(() => import('@pages/RegisterPage.jsx')) },
          {
            path: ROUTES.VERIFY_EMAIL,
            lazy: lazyPage(() => import('@pages/VerifyEmailPage.jsx')),
          },
          {
            path: ROUTES.FORGOT_PASSWORD,
            lazy: lazyPage(() => import('@pages/ForgotPasswordPage.jsx')),
          },
          {
            path: ROUTES.RESET_PASSWORD,
            lazy: lazyPage(() => import('@pages/ResetPasswordPage.jsx')),
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RequireVerifiedEmail />,
            children: [
              {
                element: <AppLayout />,
                children: [
                  { path: ROUTES.HOME, element: <Navigate to={ROUTES.BOOKS} replace /> },
                  { path: ROUTES.BOOKS, lazy: lazyPage(() => import('@pages/BooksPage.jsx')) },
                  {
                    path: ROUTES.BOOK,
                    lazy: lazyPage(() => import('@pages/BookDetailPage.jsx')),
                  },
                  { path: ROUTES.LOANS, lazy: lazyPage(() => import('@pages/LoansPage.jsx')) },
                  {
                    path: ROUTES.HISTORY,
                    lazy: lazyPage(() => import('@pages/HistoryPage.jsx')),
                  },
                  {
                    path: ROUTES.PROFILE,
                    lazy: lazyPage(() => import('@pages/ProfilePage.jsx')),
                  },
                  {
                    element: <RequireAdmin />,
                    children: [
                      {
                        path: ROUTES.ADMIN_BOOKS,
                        lazy: lazyPage(() => import('@pages/AdminBooksPage.jsx')),
                      },
                      {
                        path: ROUTES.ADMIN_USERS,
                        lazy: lazyPage(() => import('@pages/AdminUsersPage.jsx')),
                      },
                      {
                        path: ROUTES.ADMIN_USER,
                        lazy: lazyPage(() => import('@pages/AdminUserPage.jsx')),
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
