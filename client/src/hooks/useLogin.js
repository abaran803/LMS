import { useMutation } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { login } from '@services/authService.js';
import { storeTokens } from '@services/tokenStorage.js';
import { signedIn } from '@store/slices/sessionSlice.js';

/**
 * Signs in with email and password. On success the tokens are stored and the user goes into the
 * session. Navigation and form errors are left to the caller.
 */
export const useLogin = () => {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: login,
    onSuccess: ({ user, tokens }) => {
      storeTokens(tokens);
      dispatch(signedIn(user));
    },
  });
};
