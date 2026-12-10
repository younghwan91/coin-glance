export const VIEW_KEY = 'view'
const DEFAULT_INTERVAL = '1h'

/**
 * Restore the last coin and timeframe. Both are stored by name ("ETHUSDT",
 * "4h"), not by index, so they survive watchlist edits and changes to the
 * interval list; anything stale falls back to the first coin and 1h.
 */
export function parseView(
  raw: string | null | undefined, list: string[], intervals: readonly string[],
): { coin: number; interval: number } {
  const fallback = Math.max(0, intervals.indexOf(DEFAULT_INTERVAL))
  try {
    const v = JSON.parse(raw ?? '')
    const coin = typeof v?.symbol === 'string' ? list.indexOf(v.symbol) : -1
    const iv = typeof v?.interval === 'string' ? intervals.indexOf(v.interval) : -1
    return { coin: Math.max(0, coin), interval: iv >= 0 ? iv : fallback }
  } catch {
    return { coin: 0, interval: fallback }
  }
}
