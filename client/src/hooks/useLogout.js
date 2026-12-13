import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useDispatch } from 'react-redux';

import { logout } from '@services/authService.js';
import { clearTokens, getRefreshToken } from '@services/tokenStorage.js';
import { signedOut } from '@store/slices/sessionSlice.js';

/**
 * Returns a function that signs out at once, whatever the server says: the tokens, the session
 * and every cached query are dropped, then `POST /auth/logout` ends the server session in the
 * background. If that call fails (offline, server down), the server session lives on until its
 * refresh token expires; the browser no longer holds the token either way. Navigation and toasts
 * are left to the caller, which should navigate first, so `RequireAuth` doesn't send the user to
 * login with `state.from` set.
 */
export const useLogout = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useCallback(() => {
    const refreshToken = getRefreshToken();

    clearTokens();
    dispatch(signedOut());
    queryClient.clear(); // the next user must not see this user's data

    if (refreshToken) {
      logout({ refreshToken }).catch(() => {
        // Ignored: signing out locally never depends on the server.
      });
    }
  }, [dispatch, queryClient]);
};
