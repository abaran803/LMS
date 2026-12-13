import { useMutation } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { register } from '@services/authService.js';
import { storeTokens } from '@services/tokenStorage.js';
import { signedIn } from '@store/slices/sessionSlice.js';

/**
 * Registers an account. On success the new user is signed in: the tokens are stored and the user
 * goes into the session. Navigation, toasts and form errors are left to the caller.
 */
export const useRegister = () => {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: register,
    onSuccess: ({ user, tokens }) => {
      storeTokens(tokens);
      dispatch(signedIn(user));
    },
  });
};
