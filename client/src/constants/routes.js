// Every URL path in the app. Build paths with params via `generatePath` from react-router,
// e.g. generatePath(ROUTES.BOOK, { bookId }).
export const ROUTES = Object.freeze({
  HOME: '/',

  // Public (auth) pages
  LOGIN: '/login',
  REGISTER: '/register',
  VERIFY_EMAIL: '/verify-email',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  // Signed-in, verified-email pages
  BOOKS: '/books',
  BOOK: '/books/:bookId',
  LOANS: '/loans',
  HISTORY: '/history',
  PROFILE: '/profile',

  // Admin-only pages
  ADMIN_BOOKS: '/admin/books',
  ADMIN_USERS: '/admin/users',
  ADMIN_USER: '/admin/users/:userId',
});
