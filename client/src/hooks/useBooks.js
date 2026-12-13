import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '@constants/queryKeys.js';
import { listBooks } from '@services/bookService.js';

/**
 * One page of the book list (`GET /books`) for `params` (page, limit, sort, search, filters).
 * While a new page or filter loads, the previous result stays as `data`, with
 * `isPlaceholderData` true, so the table doesn't flash empty.
 */
export const useBooks = (params) =>
  useQuery({
    queryKey: QUERY_KEYS.books.list(params),
    queryFn: () => listBooks({ ...params, search: params.search || undefined }),
    placeholderData: keepPreviousData,
  });
