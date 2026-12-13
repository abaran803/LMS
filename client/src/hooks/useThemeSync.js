import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { THEMES } from '@constants/theme.js';
import { selectTheme } from '@store/slices/themeSlice.js';
import { applyTheme, onSystemThemeChange, storeTheme } from '@utils/theme.js';

// Keeps the page in step with the Redux theme: saves the choice, sets the `.dark` class and,
// while the choice is 'system', follows OS changes. Call once, in App.jsx.
export const useThemeSync = () => {
  const theme = useSelector(selectTheme);

  useEffect(() => {
    storeTheme(theme);
    applyTheme(theme);

    if (theme !== THEMES.SYSTEM) return undefined;
    return onSystemThemeChange(() => applyTheme(THEMES.SYSTEM));
  }, [theme]);
};
