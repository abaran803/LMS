import { REFRESH_TOKEN_STORAGE_KEY } from '@constants/auth.js';

// The access token lives in this module only, so it is gone after a reload; the refresh token is
// kept in localStorage, so a reload or a new tab can get a new access token by refreshing.

let accessToken = null;

export const getAccessToken = () => accessToken;

export const getRefreshToken = () => {
  try {
    return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    return null; // storage blocked (e.g. some private modes)
  }
};

// Saves a token pair as the API returns it (`tokens` from login, register and refresh).
export const storeTokens = ({ accessToken: nextAccessToken, refreshToken }) => {
  accessToken = nextAccessToken;
  try {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
  } catch {
    // Storage blocked: the session lasts until the page is reloaded.
  }
};

export const clearTokens = () => {
  accessToken = null;
  try {
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was saved.
  }
};
