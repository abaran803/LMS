import { QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { CLIENT_ERROR_CODES, ERROR_CODES } from '@constants/errorCodes.js';

const STALE_TIME_MS = 60 * 1000;
const MAX_QUERY_RETRIES = 2;

// Only failures that may pass on their own are worth retrying: no response (network, timeout),
// a server error or rate limiting. A 4xx (not found, forbidden, validation…) is final.
const isRetryable = (error) => {
  if (error?.code === CLIENT_ERROR_CODES.CANCELLED) return false;
  if (error?.status === 0) return true;
  return error?.status >= 500 || error?.code === ERROR_CODES.RATE_LIMITED;
};

const retryQuery = (failureCount, error) => failureCount < MAX_QUERY_RETRIES && isRetryable(error);

/**
 * The one React Query client, mounted in `App.jsx`. Exported so code outside React (e.g. sign-out)
 * can reach the cache. Errors are `ApiError`s from `httpClient`.
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // A first load that fails is shown by the page itself. Only a background refetch of data
    // already on screen fails silently otherwise, so that gets a toast.
    onError: (error, query) => {
      if (query.state.data !== undefined) toast.error(error.message);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      retry: retryQuery,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
});
