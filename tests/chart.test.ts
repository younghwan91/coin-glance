import { describe, expect, it } from 'vitest'
import { layout, tileOrigin, CHART_H, SCREEN_W, TILE_H, TILE_W, HEADER_H, VOL_H } from '../src/chart'
import { parseKlines } from '../src/binance'
import { fmtChange, fmtPrice } from '../src/format'

const k = (o: number, h: number, l: number, c: number) => ({ o, h, l, c, v: 1 })

describe('layout', () => {
  it('maps high to the top and low to the bottom, inside the chart', () => {
    const L = layout([k(10, 12, 9, 11), k(11, 15, 10, 14)])
    expect(L.y(15)).toBeLessThan(L.y(9))
    expect(L.y(15)).toBeGreaterThanOrEqual(0)
    expect(L.y(9)).toBeLessThanOrEqual(CHART_H - VOL_H)
  })
  it('survives a flat range', () => {
    const L = layout([k(5, 5, 5, 5)])
    expect(Number.isFinite(L.y(5))).toBe(true)
  })
})

describe('tiles', () => {
  it('cover the chart area exactly and fit the screen and SDK limits', () => {
    expect(TILE_W).toBeLessThanOrEqual(288)
    expect(TILE_H).toBeLessThanOrEqual(144)
    expect(TILE_W * 2).toBe(SCREEN_W)
    expect(TILE_H * 2).toBe(CHART_H)
    expect(HEADER_H + CHART_H).toBeLessThanOrEqual(288)
    expect([0, 1, 2, 3].map(tileOrigin)).toEqual([
      { x: 0, y: 0 }, { x: TILE_W, y: 0 }, { x: 0, y: TILE_H }, { x: TILE_W, y: TILE_H },
    ])
  })
})

describe('binance + format', () => {
  it('parses kline rows', () => {
    expect(parseKlines([[0, '1', '2', '0.5', '1.5', '100']])).toEqual([{ o: 1, h: 2, l: 0.5, c: 1.5, v: 100 }])
    expect(() => parseKlines({ code: -1121 })).toThrow()
  })
  it('formats prices and changes', () => {
    expect(fmtPrice(50688.4)).toBe('50688')
    expect(fmtPrice(3.4167)).toBe('3.42')
    expect(fmtPrice(0.00012346)).toBe('0.0001235')
    expect(fmtChange(100, 101)).toBe('▲1.00%')
    expect(fmtChange(100, 98.6)).toBe('▼1.40%')
  })
})
