import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { QUERY_KEYS } from '@constants/queryKeys.js';
import ApiError from '@services/ApiError.js';
import { deleteBook } from '@services/bookService.js';

/**
 * Deletes a book (admin). Call it as `mutate(bookId)`. On success the book is dropped from every
 * cached list page at once (so a list doesn't show it while it refetches), the lists are
 * invalidated and the book's cached details are removed. On a 404 (deleted meanwhile) or a 409
 * (lent out or reserved meanwhile) the book and the lists are refetched, so the page shows
 * "Book not found" or the book as unavailable. Navigation and toasts are left to the caller.
 */
export const useDeleteBook = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteBook,
    onSuccess: (_, bookId) => {
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.books.lists() }, (list) =>
        list ? { ...list, books: list.books.filter((book) => book.id !== bookId) } : list,
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.lists() });
      queryClient.removeQueries({ queryKey: QUERY_KEYS.books.detail(bookId), exact: true });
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
