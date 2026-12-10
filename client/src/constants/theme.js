export const THEMES = Object.freeze({
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
});

export const DEFAULT_THEME = THEMES.SYSTEM;

// The inline script in index.html reads this key too: change both together.
export const THEME_STORAGE_KEY = 'theme';
