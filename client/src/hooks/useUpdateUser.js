import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { updateUser } from '@services/userService.js';
import { userUpdated } from '@store/slices/sessionSlice.js';

/**
 * Updates a user (admin). Call it as `mutate({ userId, body })`. On success the returned user
 * replaces the cached detail and every user list is invalidated. When admins edit their own
 * account, the user is also merged into the session (a new email then sends them to verify it).
 * Toasts, closing the form and form errors are left to the caller.
 */
export const useUpdateUser = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();

  return useMutation({
    mutationFn: ({ userId, body }) => updateUser(userId, body),
    onSuccess: (user) => {
      queryClient.setQueryData(QUERY_KEYS.users.detail(user.id), user);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.lists() });
      if (user.id === currentUser?.id) {
        dispatch(userUpdated(user));
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.me() });
      }
    },
  });
};
