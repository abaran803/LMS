import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { listFines } from '@services/borrowService.js';

/**
 * One page of the signed-in user's fines (`GET /loans/fines`) for `params` (page, limit, status),
 * resolving with `{ fines, meta }`; `meta.summary` is what they owe in all (unpaid fines, and the
 * estimate for overdue books still out).
 */
export const useFines = (params) =>
  useQuery({
    queryKey: QUERY_KEYS.loans.fines(params),
    queryFn: () => listFines(params),
  });
