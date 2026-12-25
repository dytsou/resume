import {
  getBrowserStorage,
  getThemeFromRoot,
  setTheme,
  THEMES,
} from '../theme.ts';

function syncThemeToggle(toggle: Element, isDark: boolean) {
  const label = `Switch to ${isDark ? 'light' : 'dark'} mode`;

  toggle.setAttribute('aria-pressed', String(isDark));
  toggle.setAttribute('aria-label', label);
  toggle.textContent = label;
}

export function initThemeToggle() {
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;

  const root = document.documentElement;
  const storage = getBrowserStorage();
  const isDark = () => getThemeFromRoot(root) === THEMES.DARK;

  syncThemeToggle(toggle, isDark());
  toggle.addEventListener('click', () => {
    setTheme(root, storage, isDark() ? THEMES.LIGHT : THEMES.DARK);
    syncThemeToggle(toggle, isDark());
  });
}
