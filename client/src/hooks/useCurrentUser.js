import { useSelector } from 'react-redux';

import { selectCurrentUser } from '@store/slices/sessionSlice.js';

// The signed-in user from the Redux session, or `null` when signed out.
export const useCurrentUser = () => useSelector(selectCurrentUser);
