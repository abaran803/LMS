import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { login, logout } from '@services/authService.js';
import { getRefreshToken, storeTokens } from '@services/tokenStorage.js';
import { signedIn } from '@store/slices/sessionSlice.js';

/**
 * Dev only: signs in as one of `config.devAccounts`, replacing any current session without
 * signing out first (so the route guards don't bounce through the login page). On success the
 * new tokens and user go in, the previous user's cached queries are dropped, and the previous
 * server session is ended in the background.
 */
export const useDevSignIn = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, password }) => {
      const previousRefreshToken = getRefreshToken();
      const result = await login({ email, password });
      return { ...result, previousRefreshToken };
    },
    onSuccess: ({ user, tokens, previousRefreshToken }) => {
      storeTokens(tokens);
      queryClient.clear();
      dispatch(signedIn(user));

      if (previousRefreshToken) {
        logout({ refreshToken: previousRefreshToken }).catch(() => {
          // Ignored: the old session just lives until its token expires.
        });
      }
    },
  });
};
