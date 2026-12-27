import { byId } from './dom.ts';
import { savedTheme, saveTheme, type Theme } from './store.ts';

const ORDER: Theme[] = ['auto', 'light', 'dark'];
const LABELS: Record<Theme, string> = { auto: 'Tema: otomatik', light: 'Tema: açık', dark: 'Tema: koyu' };

export function setupTheme(): void {
  const button = byId('theme-toggle');
  const icons = button.querySelectorAll('svg');

  const apply = (theme: Theme) => {
    if (theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    button.setAttribute('aria-label', LABELS[theme]);
    button.title = LABELS[theme];
    icons.forEach((icon, i) => icon.toggleAttribute('hidden', ORDER[i] !== theme));
  };

  apply(savedTheme());
  button.addEventListener('click', () => {
    const next = ORDER[(ORDER.indexOf(savedTheme()) + 1) % ORDER.length];
    saveTheme(next);
    apply(next);
  });
}
