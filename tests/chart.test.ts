import { describe, expect, it } from 'vitest'
import {
  layout, snapLevel, quantize, hashBytes, LEVELS,
  CHART_H, CHART_W, CHART_X, CHART_Y, INFO_X, SCREEN_W, SCREEN_H, VOL_H,
} from '../src/chart'
import { parseKlines } from '../src/binance'
import { fmtAmount, fmtChange, fmtPrice } from '../src/format'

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

describe('screen layout', () => {
  it('is one image within SDK limits plus a text panel beside it', () => {
    expect(CHART_W).toBeLessThanOrEqual(288)
    expect(CHART_H).toBeLessThanOrEqual(144)
    expect(CHART_X + CHART_W).toBeLessThanOrEqual(INFO_X)
    expect(CHART_Y + CHART_H).toBeLessThanOrEqual(SCREEN_H)
    expect(SCREEN_W - INFO_X).toBeGreaterThanOrEqual(200)
  })
})

describe('grey levels and tile hash', () => {
  it('snaps every grey to one of the fixed levels', () => {
    for (let v = 0; v < 256; v++) expect(LEVELS).toContain(snapLevel(v))
    expect(snapLevel(0)).toBe(0)
    expect(snapLevel(255)).toBe(255)
    expect(snapLevel(0x14)).toBe(0x12)
  })
  it('quantizes RGBA pixels to opaque levels', () => {
    const d = new Uint8ClampedArray([10, 20, 30, 128, 250, 250, 250, 255])
    quantize(d)
    expect(LEVELS).toContain(d[0])
    expect(d[0]).toBe(d[1])
    expect(d[3]).toBe(255)
    expect(d[4]).toBe(255)
  })
  it('hashes equal bytes equally and different bytes differently', () => {
    expect(hashBytes([1, 2, 3])).toBe(hashBytes([1, 2, 3]))
    expect(hashBytes([1, 2, 3])).not.toBe(hashBytes([1, 2, 4]))
    expect(hashBytes([1, 2])).not.toBe(hashBytes([1, 2, 0]))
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
    expect(fmtAmount(3.42e9)).toBe('3.4B')
    expect(fmtAmount(1234)).toBe('1.2K')
    expect(fmtAmount(12)).toBe('12')
  })
})
