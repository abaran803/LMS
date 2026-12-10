import { DEFAULT_THEME, THEME_STORAGE_KEY, THEMES } from '@constants/theme.js';

// The first paint is themed by the inline script in index.html; these keep it in step afterwards.

const DARK_QUERY = '(prefers-color-scheme: dark)';

const isTheme = (value) => Object.values(THEMES).includes(value);

// The saved choice ('light', 'dark' or 'system'), or the default when none is saved.
export const getStoredTheme = () => {
  try {
    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(theme) ? theme : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME; // storage blocked (e.g. some private modes)
  }
};

export const storeTheme = (theme) => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
};

// 'system' becomes 'light' or 'dark' from the OS setting.
export const resolveTheme = (theme) => {
  if (theme !== THEMES.SYSTEM) return theme;
  return window.matchMedia(DARK_QUERY).matches ? THEMES.DARK : THEMES.LIGHT;
};

export const applyTheme = (theme) => {
  document.documentElement.classList.toggle('dark', resolveTheme(theme) === THEMES.DARK);
};

// Calls back with 'light' or 'dark' whenever the OS setting changes; returns an unsubscribe.
export const onSystemThemeChange = (callback) => {
  const media = window.matchMedia(DARK_QUERY);
  const listener = () => callback(resolveTheme(THEMES.SYSTEM));
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};
