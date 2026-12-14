export type Mode = 'dark' | 'light'
export const themeKey = 'jme-book-theme'
export function isMode(value: unknown): value is Mode {
  return value === 'light' || value === 'dark'
}

export function savedMode(): Mode {
  try {
    const value = localStorage.getItem(themeKey)
    if (isMode(value)) return value
  } catch {
    // The offline edition can run with storage disabled.
  }
  return document.documentElement.dataset.defaultTheme === 'light' ? 'light' : 'dark'
}
