import { createSlice } from '@reduxjs/toolkit';

import { getStoredTheme } from '@utils/theme.js';

// The user's choice: 'light', 'dark' or 'system'. Saving it and applying the `.dark` class are
// done by useThemeSync(), so this slice stays free of side effects.
const initialState = {
  theme: getStoredTheme(),
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    themeChanged: (state, action) => {
      state.theme = action.payload;
    },
  },
  selectors: {
    selectTheme: (state) => state.theme,
  },
});

export const { themeChanged } = themeSlice.actions;
export const { selectTheme } = themeSlice.selectors;
export default themeSlice;
