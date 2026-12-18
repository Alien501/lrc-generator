export type Theme = "system" | "light" | "dark";

const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

export const isDark = (theme: Theme) => theme === "dark" || (theme === "system" && prefersDark());

/** Puts the `dark` class on <html> (the CSS variables follow it) and keeps "system" in step with the device. */
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", isDark(theme));
  document.documentElement.style.colorScheme = isDark(theme) ? "dark" : "light";
}

export function followSystemTheme(current: () => Theme) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => applyTheme(current()));
}
