import { combineSlices, configureStore } from '@reduxjs/toolkit';

import config from '@config/index.js';
import sessionSlice from '@store/slices/sessionSlice.js';
import themeSlice from '@store/slices/themeSlice.js';

// Each slice is mounted under its own name (`state.session`, `state.theme`).
const rootReducer = combineSlices(sessionSlice, themeSlice);

export const store = configureStore({
  reducer: rootReducer,
  devTools: config.isDev,
});
