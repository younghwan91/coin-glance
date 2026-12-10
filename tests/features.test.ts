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
    expect(parseTicker({
      symbol: 'BTCUSDT', lastPrice: '48176.30', priceChangePercent: '-2.941',
      highPrice: '49000', lowPrice: '47000.5', quoteVolume: '1200000000',
    })).toEqual({
      symbol: 'BTCUSDT', last: 48176.3, changePct: -2.941, high: 49000, low: 47000.5, quoteVolume: 1.2e9,
    })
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
  const ivs = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'] as const
  it('restores coin and timeframe by name', () => {
    expect(parseView('{"symbol":"ETHUSDT","interval":"4h"}', list, ivs)).toEqual({ coin: 1, interval: 4 })
  })
  it('falls back to the first coin and 1h on stale, legacy or broken data', () => {
    expect(parseView('{"symbol":"XRPUSDT","interval":"3d"}', list, ivs)).toEqual({ coin: 0, interval: 3 })
    expect(parseView('{"symbol":"ETHUSDT","interval":1}', list, ivs)).toEqual({ coin: 1, interval: 3 })
    expect(parseView(null, list, ivs)).toEqual({ coin: 0, interval: 3 })
    expect(parseView('nope', list, ivs)).toEqual({ coin: 0, interval: 3 })
  })
})

describe('intervals', () => {
  it('every interval has a Korean label', async () => {
    const { INTERVALS, INTERVAL_LABELS } = await import('../src/binance')
    for (const iv of INTERVALS) expect(INTERVAL_LABELS[iv]).toMatch(/봉$/)
  })
})

describe('phone page', () => {
  it('names the data source and says it is not advice', async () => {
    const { DISCLAIMER } = await import('../src/phone')
    expect(DISCLAIMER).toMatch(/Binance/)
    expect(DISCLAIMER).toMatch(/not investment advice/)
  })
})

describe('intervalLabel', () => {
  it('uses Korean names only for Korean phones', async () => {
    const { intervalLabel } = await import('../src/binance')
    expect(intervalLabel('1h', 'ko-KR')).toBe('1시간봉')
    expect(intervalLabel('1d', 'ko')).toBe('일봉')
    expect(intervalLabel('1h', 'en-US')).toBe('1h')
    expect(intervalLabel('1w', undefined)).toBe('1w')
  })
})
