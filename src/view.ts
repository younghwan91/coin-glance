export const VIEW_KEY = 'view'
const DEFAULT_INTERVAL = 1 // 1h

/**
 * Restore the last coin and timeframe. The coin is stored by symbol so the
 * view survives watchlist edits; anything stale falls back to the defaults.
 */
export function parseView(raw: string | null | undefined, list: string[], intervals: number): { coin: number; interval: number } {
  try {
    const v = JSON.parse(raw ?? '')
    const coin = typeof v?.symbol === 'string' ? list.indexOf(v.symbol) : -1
    const iv = Number.isInteger(v?.interval) && v.interval >= 0 && v.interval < intervals ? v.interval : DEFAULT_INTERVAL
    return { coin: Math.max(0, coin), interval: iv }
  } catch {
    return { coin: 0, interval: DEFAULT_INTERVAL }
  }
}
