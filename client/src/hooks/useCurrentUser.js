import { ACCOUNT_TYPES } from '@constants/accountType.js';

// TEMPORARY STUB until the Redux store (step 14) and login (module A) exist: a signed-in,
// verified admin, so every page is reachable in dev. Step 14 replaces the body with a Redux
// selector; callers (the route guards, the sidebar) stay the same. `null` means signed out.
const STUB_USER = Object.freeze({
  id: '00000000-0000-0000-0000-000000000000',
  name: 'Dev Admin',
  email: 'dev.admin@example.com',
  accountType: ACCOUNT_TYPES.ADMIN,
  emailVerifiedAt: '2026-01-01T00:00:00.000Z',
});

export function useCurrentUser() {
  return STUB_USER;
}
