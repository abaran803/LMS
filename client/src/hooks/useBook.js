import { useQuery, useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { getBook } from '@services/bookService.js';

// The book's row in any cached book list page. List rows carry the same fields as
// `GET /books/:id`, so arriving from a list shows the book at once while the fetch runs.
const findInLists = (queryClient, bookId) =>
  queryClient
    .getQueriesData({ queryKey: QUERY_KEYS.books.lists() })
    .flatMap(([, data]) => data?.books ?? [])
    .find((book) => book.id === bookId);

/**
 * One book (`GET /books/:id`). Starts from a cached list row when there is one
 * (`isPlaceholderData` true until the fetch returns). Pass `enabled: false` for an id that
 * can't be valid, so no request is sent.
 */
export const useBook = (bookId, { enabled = true } = {}) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: QUERY_KEYS.books.detail(bookId),
    queryFn: () => getBook(bookId),
    placeholderData: () => findInLists(queryClient, bookId),
    enabled,
  });
};
