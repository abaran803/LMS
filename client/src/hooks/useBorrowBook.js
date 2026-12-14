import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { QUERY_KEYS } from '@constants/queryKeys.js';
import ApiError from '@services/ApiError.js';
import { borrowBook } from '@services/borrowService.js';

/**
 * Borrows a book for the signed-in user. Call it as `mutate(bookId)`. On success the cached book
 * is marked unavailable at once, the user's reservation of it (borrowing collects it) is dropped
 * from the cached reservations, and every book, loan and reservation query is invalidated. On a 404 (deleted
 * meanwhile) or a 409 (e.g. lent out meanwhile) the book and the lists are refetched, so the page
 * shows "Book not found" or the book as unavailable. Toasts and messages are left to the caller.
 */
export const useBorrowBook = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: borrowBook,
    onSuccess: (_, bookId) => {
      queryClient.setQueryData(QUERY_KEYS.reservations.mine(), (reservations) =>
        reservations?.filter((reservation) => reservation.book.id !== bookId),
      );
      queryClient.setQueryData(QUERY_KEYS.books.detail(bookId), (book) =>
        book ? { ...book, isAvailable: false } : book,
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.all });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans.all });
      // Borrowing a book you reserved collects the reservation.
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.reservations.all });
    },
    onError: (error, bookId) => {
      const { code } = ApiError.from(error);
      if (code === ERROR_CODES.NOT_FOUND || code === ERROR_CODES.CONFLICT) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.detail(bookId) });
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.lists() });
      }
    },
  });
};
