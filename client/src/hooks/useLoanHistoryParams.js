import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { loanHistoryParamsSchema } from '@schemas/borrowSchemas.js';

// Every value at its default, so `setParams` can leave defaults out of the URL.
const DEFAULTS = loanHistoryParamsSchema.parse({});

/**
 * The borrowing history's filter and page on `/history`, kept in the URL query so a reload, the
 * back button or a shared link shows the same view. `params` is always valid (bad values fall
 * back to their defaults). `setParams(changes)` merges `changes` in; any change other than the
 * page goes back to page 1.
 */
export const useLoanHistoryParams = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo(
    () => loanHistoryParamsSchema.parse(Object.fromEntries(searchParams)),
    [searchParams],
  );

  const setParams = useCallback(
    (changes, { replace = false } = {}) => {
      const next = { ...params, page: DEFAULTS.page, ...changes };
      const query = new URLSearchParams();
      Object.entries(next).forEach(([key, value]) => {
        if (value !== undefined && value !== '' && value !== DEFAULTS[key]) {
          query.set(key, String(value));
        }
      });
      setSearchParams(query, { replace });
    },
    [params, setSearchParams],
  );

  return { params, setParams };
};
