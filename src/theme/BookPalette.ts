import palettes from '../../content/themes.json'
import type { Mode } from './preferences'

export type Swatches = (typeof palettes)[Mode]
type Painter = (palette: Swatches, mode: Mode) => void

// Each independent part of the book can catch up when it becomes visible.
// Only colors and texture pixels change. Geometry, folds and camera stay intact.
export class BookPalette {
  private painters: Painter[] = []
  constructor(private mode: Mode) {}
  get current() {
    return this.mode
  }
  paint(fn: Painter) {
    this.painters.push(fn)
    fn(palettes[this.mode], this.mode)
  }
  setMode(mode: Mode) {
    if (mode === this.mode) return
    this.mode = mode
    for (const fn of this.painters) fn(palettes[mode], mode)
  }
}
