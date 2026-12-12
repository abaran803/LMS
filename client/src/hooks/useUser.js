import { useQuery, useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { getUser } from '@services/userService.js';

// The user's row in any cached user list page. List rows carry the same fields as
// `GET /users/:id`, so arriving from the list shows the user at once while the fetch runs.
const findInLists = (queryClient, userId) =>
  queryClient
    .getQueriesData({ queryKey: QUERY_KEYS.users.lists() })
    .flatMap(([, data]) => data?.users ?? [])
    .find((user) => user.id === userId);

/**
 * One user for admins (`GET /users/:id`). Starts from a cached list row when there is one
 * (`isPlaceholderData` true until the fetch returns). Pass `enabled: false` for an id that
 * can't be valid, so no request is sent.
 */
export const useUser = (userId, { enabled = true } = {}) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: QUERY_KEYS.users.detail(userId),
    queryFn: () => getUser(userId),
    placeholderData: () => findInLists(queryClient, userId),
    enabled,
  });
};
