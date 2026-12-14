import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { listMyLoans } from '@services/borrowService.js';

/** The signed-in user's open loans (`GET /loans/me`), soonest due first. */
export const useMyLoans = () =>
  useQuery({
    queryKey: QUERY_KEYS.loans.mine(),
    queryFn: listMyLoans,
  });
