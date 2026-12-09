export const DEFAULT_WATCHLIST = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']
export const MAX_WATCHLIST = 20
export const STORAGE_KEY = 'watchlist'

/**
 * Turn what a person types ("btc", "ETH/USDT", " sol ") into a Binance
 * USDT-M symbol ("BTCUSDT"). Returns null when nothing usable is left.
 */
export function normalizeSymbol(input: string): string | null {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!s) return null
  const base = s.endsWith('USDT') ? s.slice(0, -4) : s
  if (!base || base.length > 15) return null
  return `${base}USDT`
}

/** Short label for the glasses header: BTCUSDT -> BTC. */
export function baseOf(symbol: string): string {
  return symbol.endsWith('USDT') ? symbol.slice(0, -4) : symbol
}

/** Parse stored JSON; anything malformed falls back to the default list. */
export function parseWatchlist(raw: string | null | undefined): string[] {
  if (!raw) return [...DEFAULT_WATCHLIST]
  try {
    const v = JSON.parse(raw)
    if (!Array.isArray(v)) return [...DEFAULT_WATCHLIST]
    const out: string[] = []
    for (const x of v) {
      const s = typeof x === 'string' ? normalizeSymbol(x) : null
      if (s && !out.includes(s)) out.push(s)
    }
    return out.length ? out.slice(0, MAX_WATCHLIST) : [...DEFAULT_WATCHLIST]
  } catch {
    return [...DEFAULT_WATCHLIST]
  }
}

/** Add a symbol; returns a new list, unchanged if duplicate or full. */
export function addSymbol(list: string[], symbol: string): string[] {
  if (list.includes(symbol) || list.length >= MAX_WATCHLIST) return list
  return [...list, symbol]
}

/** Remove a symbol, but never leave the list empty. */
export function removeSymbol(list: string[], symbol: string): string[] {
  const next = list.filter(s => s !== symbol)
  return next.length ? next : list
}

/** Step an index around a ring of `n` items. */
export function cycle(i: number, delta: number, n: number): number {
  return ((i + delta) % n + n) % n
}
