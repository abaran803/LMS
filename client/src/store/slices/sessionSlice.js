import { createSlice } from '@reduxjs/toolkit';

// `user` is the signed-in user as the server returns it (login, register, GET /users/me), or
// `null` when signed out; `useRestoreSession` fills it after a page load. Only the session lives here; other API data belongs in React Query.
const initialState = {
  user: null,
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
