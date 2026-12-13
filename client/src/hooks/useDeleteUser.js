import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { QUERY_KEYS } from '@constants/queryKeys.js';
import ApiError from '@services/ApiError.js';
import { deleteUser } from '@services/userService.js';

/**
 * Deletes a user (admin). Call it as `mutate(userId)`. On success the user is dropped from every
 * cached list page at once (so the list doesn't show them while it refetches), the lists are
 * invalidated and the user's cached details are removed. On a 404 (someone deleted them first)
 * the details are refetched, so a details page shows "User not found". Navigation and toasts
 * are left to the caller.
 */
export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteUser,
    onSuccess: (_, userId) => {
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.users.lists() }, (list) =>
        list ? { ...list, users: list.users.filter((user) => user.id !== userId) } : list,
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.lists() });
      queryClient.removeQueries({ queryKey: QUERY_KEYS.users.detail(userId), exact: true });
    },
    onError: (error, userId) => {
      if (ApiError.from(error).code === ERROR_CODES.NOT_FOUND) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.detail(userId) });
      }
    },
  });
};
