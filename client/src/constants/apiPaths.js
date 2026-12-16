// API endpoint paths, relative to `config.api.baseUrl` (which already holds `/api/v1`). Mirrors
// the server's route paths. Build paths with params with `generatePath` from react-router.
export const API_PATHS = Object.freeze({
  AUTH: Object.freeze({
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    PASSWORD: '/auth/password',
    VERIFY_EMAIL: '/auth/verify-email',
    RESEND_VERIFICATION: '/auth/verify-email/resend',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  }),
  USERS: Object.freeze({
    LIST: '/users',
    CREATE: '/users',
    ME: '/users/me',
    BY_ID: '/users/:userId',
    UPDATE: '/users/:userId',
    DELETE: '/users/:userId',
  }),
  BOOKS: Object.freeze({
    LIST: '/books',
    CREATE: '/books',
    BY_ID: '/books/:bookId',
    UPDATE: '/books/:bookId',
    DELETE: '/books/:bookId',
  }),
  LOANS: Object.freeze({
    CREATE: '/loans',
    MINE: '/loans/me',
    HISTORY: '/loans/history',
    FINES: '/loans/fines',
    RETURN: '/loans/:loanId/return',
    RENEW: '/loans/:loanId/renew',
  }),
  RESERVATIONS: Object.freeze({
    CREATE: '/reservations',
    MINE: '/reservations/me',
    CANCEL: '/reservations/:reservationId/cancel',
  }),
});
