import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { QUERY_KEYS } from '@constants/queryKeys.js';
import ApiError from '@services/ApiError.js';
import { returnLoan } from '@services/borrowService.js';

/**
 * Returns a borrowed book. Call it as `mutate(loanId)`; it resolves with `{ loan, fine }`. On
 * success the loan is dropped from the cached open loans at once, the cached book is marked
 * available, and every loan and book query is invalidated. On a 404 or 409 (returned or gone
 * meanwhile) the open loans are refetched. Toasts are left to the caller.
 */
export const useReturnLoan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: returnLoan,
    onSuccess: ({ loan }) => {
      queryClient.setQueryData(QUERY_KEYS.loans.mine(), (loans) =>
        loans?.filter((openLoan) => openLoan.id !== loan.id),
      );
      queryClient.setQueryData(QUERY_KEYS.books.detail(loan.bookId), (book) =>
        book ? { ...book, isAvailable: true } : book,
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.all });
    },
    onError: (error) => {
      const { code } = ApiError.from(error);
      if (code === ERROR_CODES.NOT_FOUND || code === ERROR_CODES.CONFLICT) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans.all });
      }
    },
  });
};
