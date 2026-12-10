import { describe, expect, it } from 'vitest'
import { sma } from '../src/chart'
import { parseTicker } from '../src/binance'
import { OVERVIEW_ROWS, fmtPct, overviewText } from '../src/overview'
import { parseView } from '../src/view'

describe('sma', () => {
  it('starts once the window is full', () => {
    expect(sma([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5])
    expect(sma([5], 3)).toEqual([null])
  })
})

describe('parseTicker', () => {
  it('reads 24h fields', () => {
    expect(parseTicker({ symbol: 'BTCUSDT', lastPrice: '48176.30', priceChangePercent: '-2.941' }))
      .toEqual({ symbol: 'BTCUSDT', last: 48176.3, changePct: -2.941 })
    expect(() => parseTicker({ code: -1121 })).toThrow()
  })
})

describe('overview', () => {
  const list = Array.from({ length: 15 }, (_, i) => `C${i}USDT`)
  const tickers = new Map([['C0USDT', { symbol: 'C0USDT', last: 50000, changePct: 1.234 }]])

  it('marks the selected row and shows prices', () => {
    const text = overviewText(list, tickers, 0)
    const rows = text.split('\n')
    expect(rows[0]).toContain('1/15')
    expect(rows[1]).toMatch(/^> C0\s+50000\s+▲1\.23%$/)
    expect(rows[2]).toContain('...')
  })

  it('keeps the cursor on screen when scrolled past one page', () => {
    const rows = overviewText(list, tickers, 14).split('\n').slice(1)
    expect(rows).toHaveLength(OVERVIEW_ROWS)
    expect(rows[rows.length - 1]).toMatch(/^> C14 /)
  })

  it('formats percent', () => {
    expect(fmtPct(-0.4)).toBe('▼0.40%')
    expect(fmtPct(NaN)).toBe('-')
  })
})

describe('parseView', () => {
  const list = ['BTCUSDT', 'ETHUSDT']
  it('restores by symbol', () => {
    expect(parseView('{"symbol":"ETHUSDT","interval":3}', list, 4)).toEqual({ coin: 1, interval: 3 })
  })
  it('falls back on stale or broken data', () => {
    expect(parseView('{"symbol":"XRPUSDT","interval":9}', list, 4)).toEqual({ coin: 0, interval: 1 })
    expect(parseView(null, list, 4)).toEqual({ coin: 0, interval: 1 })
    expect(parseView('nope', list, 4)).toEqual({ coin: 0, interval: 1 })
  })
})
