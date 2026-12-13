import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { resetPassword } from '@services/authService.js';
import { clearTokens } from '@services/tokenStorage.js';
import { signedOut } from '@store/slices/sessionSlice.js';

/**
 * Sets a new password with the token from the reset link. The server signs out every session, so
 * on success any session this browser holds is dropped too (tokens, session, cached queries),
 * without calling `POST /auth/logout`: that session is already over. Navigation, toasts and form
 * errors are left to the caller.
 */
export const useResetPassword = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resetPassword,
    onSuccess: () => {
      clearTokens();
      dispatch(signedOut());
      queryClient.clear();
    },
  });
};
