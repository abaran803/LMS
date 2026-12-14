import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { QUERY_KEYS } from '@constants/queryKeys.js';
import ApiError from '@services/ApiError.js';
import { cancelReservation } from '@services/reservationService.js';

/**
 * Cancels one of the signed-in user's reservations. Call it as `mutate(reservationId)`; it
 * resolves with the cancelled reservation. On success the reservation is dropped from the cached
 * list at once, the cached book is marked available, and every reservation and book query is
 * invalidated. On a 404 or 409 (cancelled, collected or expired meanwhile) the reservations and
 * books are refetched. Toasts are left to the caller.
 */
export const useCancelReservation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelReservation,
    onSuccess: (cancelled) => {
      queryClient.setQueryData(QUERY_KEYS.reservations.mine(), (reservations) =>
        reservations?.filter((reservation) => reservation.id !== cancelled.id),
      );
      queryClient.setQueryData(QUERY_KEYS.books.detail(cancelled.book.id), (book) =>
        book ? { ...book, isAvailable: true } : book,
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.reservations.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.all });
    },
    onError: (error) => {
      const { code } = ApiError.from(error);
      if (code === ERROR_CODES.NOT_FOUND || code === ERROR_CODES.CONFLICT) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.reservations.all });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.all });
      }
    },
  });
};
