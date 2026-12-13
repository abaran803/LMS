import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { bookListParamsSchema } from '@schemas/bookSchemas.js';

/**
 * A book list's search, filters, sort and page, kept in the URL query so a reload, the back
 * button or a shared link shows the same view. `schema` parses the query:
 * `bookListParamsSchema` (the catalogue) or `adminBookListParamsSchema` (no filters), so a
 * filter in the URL that the page doesn't show is ignored. `params` is always valid (bad values
 * fall back to their defaults). `setParams(changes)` merges `changes` in; any change other than
 * the page goes back to page 1. It replaces the history entry for a search keystroke
 * (`{ replace: true }`) and pushes one otherwise.
 */
export const useBookListParams = (schema = bookListParamsSchema) => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Every value at its default, so `setParams` can leave defaults out of the URL.
  const defaults = useMemo(() => schema.parse({}), [schema]);

  const params = useMemo(
    () => schema.parse(Object.fromEntries(searchParams)),
    [schema, searchParams],
  );

  const setParams = useCallback(
    (changes, { replace = false } = {}) => {
      const next = { ...params, page: defaults.page, ...changes };
      const query = new URLSearchParams();
      Object.entries(next).forEach(([key, value]) => {
        if (value !== undefined && value !== '' && value !== defaults[key]) {
          query.set(key, String(value));
        }
      });
      setSearchParams(query, { replace });
    },
    [params, defaults, setSearchParams],
  );

  return { params, setParams };
};
