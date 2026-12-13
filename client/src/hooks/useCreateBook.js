import { useMutation, useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { createBook } from '@services/bookService.js';

/**
 * Adds a book (admin). On success every book list is invalidated, so the new book shows up.
 * Toasts, closing the form and form errors are left to the caller.
 */
export const useCreateBook = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBook,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.books.lists() }),
  });
};
