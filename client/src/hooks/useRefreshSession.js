import { useMutation } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { refreshSession } from '@services/httpClient.js';
import { getMe } from '@services/userService.js';
import { signedIn } from '@store/slices/sessionSlice.js';

/**
 * Gets new tokens and the user afresh, then puts the user in the session: for when the email was
 * verified elsewhere (another tab or device) and this session's access token still says
 * "unverified". Resolves with the user; whether it is verified now is the caller's to check. A
 * refused refresh (401/403, e.g. the grace period is over) signs out, as `httpClient` does.
 */
export const useRefreshSession = () => {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: async () => {
      await refreshSession();
      return getMe();
    },
    onSuccess: (user) => {
      dispatch(signedIn(user));
    },
  });
};
