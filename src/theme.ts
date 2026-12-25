export const THEMES = Object.freeze({
  DARK: 'dark',
  LIGHT: 'light',
});

export type Theme = (typeof THEMES)[keyof typeof THEMES];

export const THEME_ATTRIBUTE = 'data-theme';
export const THEME_STORAGE_KEY = 'resume-theme';

function normalizeTheme(theme: string | null): Theme {
  return theme === THEMES.DARK ? THEMES.DARK : THEMES.LIGHT;
}

export function persistTheme(
  storage: Pick<Storage, 'setItem'> | null,
  theme: Theme
) {
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(THEME_STORAGE_KEY, normalizeTheme(theme));
    return true;
  } catch {
    return false;
  }
}

export function getBrowserStorage(
  globalObject: { localStorage?: Storage } = globalThis
) {
  try {
    return globalObject?.localStorage ?? null;
  } catch {
    return null;
  }
}

export function getThemeFromRoot(root: Pick<Element, 'getAttribute'>) {
  return normalizeTheme(root.getAttribute(THEME_ATTRIBUTE));
}

export function applyTheme(
  root: Pick<Element, 'setAttribute' | 'removeAttribute'>,
  theme: Theme
) {
  const nextTheme = normalizeTheme(theme);

  if (nextTheme === THEMES.DARK) {
    root.setAttribute(THEME_ATTRIBUTE, THEMES.DARK);
  } else {
    root.removeAttribute(THEME_ATTRIBUTE);
  }

  return nextTheme;
}

export function setTheme(
  root: Parameters<typeof applyTheme>[0],
  storage: Parameters<typeof persistTheme>[0],
  theme: Theme
) {
  const nextTheme = applyTheme(root, theme);

  return {
    persisted: persistTheme(storage, nextTheme),
    theme: nextTheme,
  };
}
