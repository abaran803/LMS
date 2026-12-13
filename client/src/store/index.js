import { combineSlices, configureStore } from '@reduxjs/toolkit';

import config from '@config/index.js';
import sessionSlice from '@store/slices/sessionSlice.js';
import themeSlice from '@store/slices/themeSlice.js';

// Each slice is mounted under its own name (`state.session`, `state.theme`).
const rootReducer = combineSlices(sessionSlice, themeSlice);

// Builds a store. The app uses the one `store` below; tests build a fresh one each, optionally
// starting from `preloadedState`.
export const createStore = (preloadedState) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    devTools: config.isDev,
  });

export const store = createStore();
