export type Theme = "light" | "dark";

export const THEME_KEY = "theme";

export const nextTheme = (t: Theme): Theme => (t === "light" ? "dark" : "light");

// Inlined first in <head> so the right palette is set before first paint (no white flash in dark mode).
export const themeInitScript = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark"){try{t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){t="light"}}document.documentElement.dataset.theme=t})();`;
