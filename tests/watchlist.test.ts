import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WATCHLIST, MAX_WATCHLIST, addSymbol, baseOf, cycle, normalizeSymbol, parseWatchlist, removeSymbol,
} from '../src/watchlist'

describe('normalizeSymbol', () => {
  it.each([
    ['btc', 'BTCUSDT'], [' Eth ', 'ETHUSDT'], ['SOL/USDT', 'SOLUSDT'], ['dogeusdt', 'DOGEUSDT'], ['1000pepe', '1000PEPEUSDT'],
  ])('%s -> %s', (i, o) => expect(normalizeSymbol(i)).toBe(o))
  it.each(['', '  ', 'usdt', '/-', 'x'.repeat(16)])('rejects %j', i => expect(normalizeSymbol(i)).toBeNull())
})

describe('parseWatchlist', () => {
  it('defaults when empty or broken', () => {
    for (const raw of [null, undefined, '', '{', '{}', '[]', '[1,2]']) expect(parseWatchlist(raw)).toEqual(DEFAULT_WATCHLIST)
  })
  it('normalizes and dedupes', () => {
    expect(parseWatchlist('["btc","BTCUSDT","eth"]')).toEqual(['BTCUSDT', 'ETHUSDT'])
  })
  it('caps the length', () => {
    const many = JSON.stringify(Array.from({ length: 30 }, (_, i) => `C${i}`))
    expect(parseWatchlist(many)).toHaveLength(MAX_WATCHLIST)
  })
})

describe('list edits', () => {
  it('adds once', () => {
    expect(addSymbol(['BTCUSDT'], 'ETHUSDT')).toEqual(['BTCUSDT', 'ETHUSDT'])
    expect(addSymbol(['BTCUSDT'], 'BTCUSDT')).toEqual(['BTCUSDT'])
  })
  it('never removes the last coin', () => {
    expect(removeSymbol(['BTCUSDT', 'ETHUSDT'], 'BTCUSDT')).toEqual(['ETHUSDT'])
    expect(removeSymbol(['BTCUSDT'], 'BTCUSDT')).toEqual(['BTCUSDT'])
  })
  it('cycles both ways', () => {
    expect(cycle(0, -1, 3)).toBe(2)
    expect(cycle(2, 1, 3)).toBe(0)
  })
  it('labels by base asset', () => expect(baseOf('BTCUSDT')).toBe('BTC'))
})
