// Tiny theme manager: toggles the `dark` class on <html> and remembers the
// choice in localStorage. Falls back to the OS preference when nothing is saved.
const KEY = "sahulat_theme";

export const getStoredTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* ignore */
  }
  // No saved choice -> follow the operating system.
  const prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
};

export const applyTheme = (theme) => {
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
};

// Call once at startup (before React renders) to avoid a flash of the wrong theme.
export const initTheme = () => {
  applyTheme(getStoredTheme());
};

// Flip the theme, persist it, and return the new value.
export const toggleTheme = () => {
  const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  return next;
};
