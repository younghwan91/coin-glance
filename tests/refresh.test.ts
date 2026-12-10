import { describe, expect, it } from 'vitest'
import { refreshAction, IDLE_MS, IMAGE_EVERY } from '../src/refresh'

describe('refreshAction', () => {
  it('refreshes text often and the chart image only every Nth tick', () => {
    const acts = Array.from({ length: IMAGE_EVERY * 2 }, (_, i) => refreshAction(i + 1, 0, false))
    expect(acts.filter(a => a === 'full')).toHaveLength(2)
    expect(acts.filter(a => a === 'text')).toHaveLength(IMAGE_EVERY * 2 - 2)
  })
  it('pauses once after the idle limit, then does nothing', () => {
    expect(refreshAction(1, IDLE_MS, false)).toBe('pause')
    expect(refreshAction(2, IDLE_MS + 15_000, true)).toBe('none')
    expect(refreshAction(IMAGE_EVERY, IDLE_MS, true)).toBe('none')
  })
})
