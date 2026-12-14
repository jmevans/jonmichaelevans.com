export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export function smooth(a: number, b: number, t: number) {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export type Frame = {
  source: number
  destination: number
  mode: 'open' | 'turn'
  progress: number
  direction: number
}
export const idle = (source: number): Frame => ({
  source,
  destination: source,
  mode: 'open',
  progress: 1,
  direction: 1,
})

// Turn the front board and the page itself about the spine. All pop-ups share
// a second, reversible progress clock and can only rise when the hinge is clear.
export function sample({ source, destination, progress: t, mode }: Frame) {
  const turn = mode === 'turn'
  const leaf = turn ? smooth(0.293, 0.691, t) : 0
  return {
    angle: turn ? 1 : smooth(0.036, 0.525, t),
    leaf,
    rise: turn ? (t <= 0.5 ? 1 - smooth(0, 0.307, t) : smooth(0.675, 1, t)) : smooth(0.392, 0.987, t),
    arrival: leaf < 0.5 ? source : destination,
    overhead: turn ? 0 : 1 - smooth(0.066, 0.962, t),
    vista: turn ? Math.sin(leaf * Math.PI) : 0,
  }
}
