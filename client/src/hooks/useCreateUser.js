import { useMutation, useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { createUser } from '@services/userService.js';

/**
 * Creates a user (admin). On success every user list is invalidated, so the new user shows up.
 * Toasts, closing the form and form errors are left to the caller.
 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.lists() }),
  });
};
