import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { updateMe } from '@services/userService.js';
import { userUpdated } from '@store/slices/sessionSlice.js';

/**
 * Updates the signed-in user's profile. On success the returned user is merged into the session
 * (keeping its `emailVerification`, which this response lacks) and every user query is
 * invalidated. Toasts, form reset and form errors are left to the caller.
 */
export const useUpdateProfile = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMe,
    onSuccess: (user) => {
      dispatch(userUpdated(user));
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all });
    },
  });
};
