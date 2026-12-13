import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';

import { getRefreshToken } from '@services/tokenStorage.js';
import { getMe } from '@services/userService.js';
import { signedIn } from '@store/slices/sessionSlice.js';

// One request per page load, shared by StrictMode's second effect run in dev.
let restoreRequest = null;

/**
 * Restores the session after a page load. The access token lives in memory only, so when a
 * refresh token is saved the user is fetched with `GET /users/me`; its 401 makes `httpClient`
 * refresh the tokens first. If the refresh is refused, `httpClient` clears the tokens and signs
 * out; on any other failure the user stays signed out and the saved token is kept for the next
 * load. Call it once, in `App.jsx`.
 * @returns {boolean} `true` until the restore has settled; render nothing route-related meanwhile.
 */
export const useRestoreSession = () => {
  const dispatch = useDispatch();
  const [isRestoring, setIsRestoring] = useState(() => Boolean(getRefreshToken()));

  useEffect(() => {
    if (!isRestoring) return undefined;

    let isCurrent = true;
    restoreRequest ??= getMe();
    restoreRequest
      .then((user) => {
        if (isCurrent) dispatch(signedIn(user));
      })
      .catch(() => {
        // Signed out already (see above); the login page takes over.
      })
      .finally(() => {
        if (isCurrent) setIsRestoring(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [dispatch, isRestoring]);

  return isRestoring;
};
