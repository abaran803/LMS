import { useMutation, useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { updateBook } from '@services/bookService.js';

/**
 * Updates a book (admin). Call it as `mutate({ bookId, body })`. On success the returned book
 * replaces the cached detail and every book list is invalidated. Toasts, closing the form and
 * form errors are left to the caller.
 */
export const useUpdateBook = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bookId, body }) => updateBook(bookId, body),
    onSuccess: (book) => {
      queryClient.setQueryData(QUERY_KEYS.books.detail(book.id), book);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.lists() });
    },
  });
};
