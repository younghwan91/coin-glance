import type { Ticker } from './binance'
import { fmtPrice } from './format'
import { baseOf } from './watchlist'

/** Rows that fit one full-screen text container (288px / ~27px line). */
export const OVERVIEW_ROWS = 9

/** "▲2.31%" / "▼0.40%" from a 24h percent, or "-" when unknown. */
export function fmtPct(pct: number): string {
  if (!Number.isFinite(pct)) return '-'
  return `${pct >= 0 ? '▲' : '▼'}${Math.abs(pct).toFixed(2)}%`
}

/**
 * Watchlist as text lines with a cursor. Scrolls a window of OVERVIEW_ROWS
 * so the selected row is always visible.
 */
export function overviewText(list: string[], tickers: Map<string, Ticker>, selected: number): string {
  const start = Math.min(Math.max(0, selected - OVERVIEW_ROWS + 1), Math.max(0, list.length - OVERVIEW_ROWS))
  const lines = list.slice(start, start + OVERVIEW_ROWS).map((s, j) => {
    const t = tickers.get(s)
    const mark = start + j === selected ? '>' : '  '
    const price = t ? fmtPrice(t.last) : '...'
    const pct = t ? fmtPct(t.changePct) : ''
    return `${mark} ${baseOf(s).padEnd(6)}  ${price}   ${pct}`
  })
  return `Watchlist  24h          ${selected + 1}/${list.length}\n` + lines.join('\n')
}
