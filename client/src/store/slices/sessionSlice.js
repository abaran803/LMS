import { createSlice } from '@reduxjs/toolkit';

import config from '@config/index.js';
import { ACCOUNT_TYPES } from '@constants/accountType.js';

// TEMPORARY until login exists (module A, part 2): in dev the app starts signed in as this
// verified admin, so every page is reachable. Production starts signed out. Remove with module A.
const DEV_STUB_USER = Object.freeze({
  id: '00000000-0000-0000-0000-000000000000',
  name: 'Dev Admin',
  email: 'dev.admin@example.com',
  accountType: ACCOUNT_TYPES.ADMIN,
  emailVerifiedAt: '2026-01-01T00:00:00.000Z',
});

// `user` is the signed-in user as the server returns it (login, GET /users/me), or `null` when
// signed out. Only the session lives here; other API data belongs in React Query.
const initialState = {
  user: config.isDev ? DEV_STUB_USER : null,
};

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    signedIn: (state, action) => {
      state.user = action.payload;
    },
    userUpdated: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
    signedOut: (state) => {
      state.user = null;
    },
  },
  selectors: {
    selectCurrentUser: (state) => state.user,
  },
});

export const { signedIn, userUpdated, signedOut } = sessionSlice.actions;
export const { selectCurrentUser } = sessionSlice.selectors;
export default sessionSlice;
