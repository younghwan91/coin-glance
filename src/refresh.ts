// Battery: every image sent to the glasses costs Bluetooth airtime, and every
// fetch wakes the phone radio. So the timer refreshes only the text (price)
// often, redraws the chart image rarely, and stops entirely once the user has
// left the glasses alone for a while. Any input resumes it.

export const TICK_MS = 15_000
/** Redraw the chart image on every Nth tick (60 s). */
export const IMAGE_EVERY = 4
/** No input for this long: stop refreshing until the next input. */
export const IDLE_MS = 120_000

export type RefreshAction = 'text' | 'full' | 'pause' | 'none'

/**
 * What the timer should do on tick number `tick` (1, 2, ...), given how long
 * ago the last input was and whether the pause notice is already shown.
 */
export function refreshAction(tick: number, idleMs: number, paused: boolean): RefreshAction {
  if (idleMs >= IDLE_MS) return paused ? 'none' : 'pause'
  return tick % IMAGE_EVERY === 0 ? 'full' : 'text'
}
