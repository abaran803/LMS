import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { listLoanHistory } from '@services/borrowService.js';

/**
 * One page of the signed-in user's borrowing history (`GET /loans/history`) for `params` (page,
 * limit, status). While a new page or filter loads, the previous result stays as `data`, with
 * `isPlaceholderData` true, so the table doesn't flash empty.
 */
export const useLoanHistory = (params) =>
  useQuery({
    queryKey: QUERY_KEYS.loans.history(params),
    queryFn: () => listLoanHistory(params),
    placeholderData: keepPreviousData,
  });
