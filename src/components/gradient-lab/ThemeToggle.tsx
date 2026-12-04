import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export const THEME_STORAGE_KEY = 'css-gradient-lab-theme';

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme';

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    setDark(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      // Storage unavailable: the theme still changes for this visit.
    }
  };

  return (
    <button type="button" onClick={toggle} className="header-btn" aria-label={label} title={label}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
