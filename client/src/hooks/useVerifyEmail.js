import { useMutation } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { verifyEmail } from '@services/authService.js';
import { refreshSession } from '@services/httpClient.js';
import { getRefreshToken } from '@services/tokenStorage.js';
import { getMe } from '@services/userService.js';
import { signedIn } from '@store/slices/sessionSlice.js';

/**
 * Verifies the email with the token from the emailed link. When this browser holds a session, it
 * then refreshes the tokens (the old access token still says "unverified") and puts the user,
 * fetched afresh, in the session. The verification counts even if that refresh fails: the user
 * is then left as it was, and the verify-email page can try again.
 * @returns A mutation resolving with `{ user }`: the refreshed user, or `null` when signed out or
 *   the refresh failed.
 */
export const useVerifyEmail = () => {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: async (body) => {
      await verifyEmail(body);
      if (!getRefreshToken()) return { user: null };

      try {
        await refreshSession();
        return { user: await getMe() };
      } catch {
        return { user: null };
      }
    },
    onSuccess: ({ user }) => {
      if (user) dispatch(signedIn(user));
    },
  });
};
