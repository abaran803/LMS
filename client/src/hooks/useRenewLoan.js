import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { QUERY_KEYS } from '@constants/queryKeys.js';
import ApiError from '@services/ApiError.js';
import { renewLoan } from '@services/borrowService.js';

/**
 * Renews a borrowed book. Call it as `mutate(loanId)`; it resolves with the renewed loan. On
 * success the loan is swapped into the cached open loans at once (new `dueAt` and
 * `renewalCount`) and every loan query is invalidated. On a 404 or 409 (returned, overdue or
 * renewed elsewhere meanwhile) the open loans are refetched. Toasts are left to the caller.
 */
export const useRenewLoan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: renewLoan,
    onSuccess: (renewed) => {
      queryClient.setQueryData(QUERY_KEYS.loans.mine(), (loans) =>
        loans?.map((loan) => (loan.id === renewed.id ? renewed : loan)),
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans.all });
    },
    onError: (error) => {
      const { code } = ApiError.from(error);
      if (code === ERROR_CODES.NOT_FOUND || code === ERROR_CODES.CONFLICT) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans.all });
      }
    },
  });
};
