import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { listUsers } from '@services/userService.js';

/**
 * One page of the admin user list (`GET /users`) for `params` (page, limit, sort, search,
 * filters). While a new page or filter loads, the previous result stays as `data`, with
 * `isPlaceholderData` true, so the table doesn't flash empty.
 */
export const useUsers = (params) =>
  useQuery({
    queryKey: QUERY_KEYS.users.list(params),
    queryFn: () => listUsers({ ...params, search: params.search || undefined }),
    placeholderData: keepPreviousData,
  });
