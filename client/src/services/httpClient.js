import axios from 'axios';

import config from '@config/index.js';
import { API_PATHS } from '@constants/apiPaths.js';
import { ERROR_CODES } from '@constants/errorCodes.js';
import ApiError from '@services/ApiError.js';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  storeTokens,
} from '@services/tokenStorage.js';
import { signedOut } from '@store/slices/sessionSlice.js';
import { store } from '@store/index.js';

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;

const createInstance = () =>
  axios.create({
    baseURL: config.api.baseUrl,
    headers: { Accept: 'application/json' },
  });

/**
 * The axios instance every service uses. Requests carry the access token; a success resolves
 * with the envelope body `{ data, message, meta }` (without `success`); a failure rejects with an
 * `ApiError`. An expired access token is refreshed once and the request retried.
 */
const httpClient = createInstance();

// Used only for the refresh call, so it never runs the interceptors below (no refresh loop).
const refreshClient = createInstance();

// The refresh in progress, shared by every request that hit a 401 meanwhile. The server rotates
// refresh tokens and treats a token presented twice as stolen (it ends the session), so two
// refreshes must never run at once.
let refreshPromise = null;

const refreshTokens = async () => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new ApiError(HTTP_UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED, 'Signed out');

  try {
    const { data: body } = await refreshClient.post(API_PATHS.AUTH.REFRESH, { refreshToken });
    storeTokens(body.data.tokens);
  } catch (error) {
    const apiError = ApiError.from(error);
    // The session is over (invalid, reused or expired token, inactive account). A network error
    // keeps the tokens, so the next request can try again.
    if (apiError.status === HTTP_UNAUTHORIZED || apiError.status === HTTP_FORBIDDEN) {
      clearTokens();
      store.dispatch(signedOut()); // the route guards then send the user to /login
    }
    throw apiError;
  }
};

const refreshTokensOnce = () => {
  refreshPromise ??= refreshTokens().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
};

/**
 * Gets a new token pair now, without waiting for a 401: for when the access token is still valid
 * but out of date, e.g. it says "unverified" and the email was just verified. Shares a refresh
 * already in progress. A 401/403 signs out, like a refresh after a 401.
 * @returns {Promise<void>} Rejects with an `ApiError`.
 */
export const refreshSession = () => refreshTokensOnce();

// Retry after refreshing when the access token expired, or when none was sent (after a reload
// it is not in memory yet) but a refresh token is saved. Each request is retried only once.
const shouldRefresh = (apiError, requestConfig) => {
  if (apiError.status !== HTTP_UNAUTHORIZED || !requestConfig || requestConfig.isRetry) {
    return false;
  }
  if (apiError.code === ERROR_CODES.TOKEN_EXPIRED) return true;
  return (
    apiError.code === ERROR_CODES.UNAUTHORIZED &&
    !requestConfig.headers?.Authorization &&
    Boolean(getRefreshToken())
  );
};

httpClient.interceptors.request.use((requestConfig) => {
  const accessToken = getAccessToken();
  if (accessToken) requestConfig.headers.Authorization = `Bearer ${accessToken}`;
  return requestConfig;
});

httpClient.interceptors.response.use(
  // 204 No Content has an empty body.
  ({ data: body }) => ({
    data: body?.data ?? null,
    message: body?.message ?? null,
    meta: body?.meta,
  }),
  async (error) => {
    const apiError = ApiError.from(error);
    const requestConfig = error?.config;
    if (!shouldRefresh(apiError, requestConfig)) throw apiError;

    await refreshTokensOnce();
    requestConfig.isRetry = true;
    delete requestConfig.headers.Authorization; // the request interceptor sets the new one
    return httpClient(requestConfig);
  },
);

export default httpClient;
