export type Theme = "light" | "dark";

export const THEME_KEY = "theme";

export const nextTheme = (t: Theme): Theme => (t === "light" ? "dark" : "light");

export const getTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export function toggleTheme(): Theme {
  const t = nextTheme(getTheme());
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {}
  return t;
}

// Inlined first in <head> so the right palette is set before first paint (no white flash in dark mode).
// Dark unless the visitor chose light: the 3D scene is lit for a dark room.
export const themeInitScript = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="light"?"light":"dark"})();`;
