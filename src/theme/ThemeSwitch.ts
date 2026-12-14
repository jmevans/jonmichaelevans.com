import { themeKey, isMode, savedMode, type Mode } from './preferences'
import { byId } from '../controls'
import palettes from '../../content/themes.json'

export function mountThemeSwitch(paint: (mode: Mode) => void) {
  const control = byId('theme-switch')
  const root = document.documentElement
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!
  let mode: Mode = root.dataset.theme === 'light' ? 'light' : 'dark'
  function apply(value: Mode) {
    mode = value
    root.dataset.theme = value
    control.setAttribute('aria-checked', String(mode === 'light'))
    control.title = mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
    meta.content = palettes[mode].ui.ink
    paint(mode)
  }
  apply(mode)
  control.addEventListener('click', () => {
    apply(mode === 'dark' ? 'light' : 'dark')
    try {
      localStorage.setItem(themeKey, mode)
    } catch {
      // Keep this window usable when storage is unavailable.
    }
  })
  window.addEventListener('storage', (event) => {
    if (event.key === themeKey || event.key === null) {
      apply(isMode(event.newValue) ? event.newValue : savedMode())
    }
  })
  return () => mode
}
