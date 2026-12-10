import type { Candle } from './binance'

// Glasses canvas is 576x288. The chart is a single 288x144 image container
// (the SDK maximum) on the left; price and 24h stats are a text container on
// the right. Every image send holds the image path for at least 100 ms and its
// bytes go over Bluetooth, so one image per update is the floor; text updates
// are much cheaper.
export const SCREEN_W = 576
export const SCREEN_H = 288
export const CHART_W = 288
export const CHART_H = 144
export const CHART_X = 0
export const CHART_Y = (SCREEN_H - CHART_H) / 2
export const INFO_X = CHART_W + 8
const PAD_TOP = 6
const PAD_BOTTOM = 6
/** Bottom strip for volume bars; the price plot sits above it. */
export const VOL_H = 22
export const VISIBLE = 48
export const MA_PERIOD = 20

export type Layout = { hi: number; lo: number; y: (p: number) => number; x: (i: number) => number; bodyW: number }

/** Price-to-pixel mapping for a set of candles. Flat ranges don't divide by zero. */
export function layout(ks: Candle[], w = CHART_W, h = CHART_H - VOL_H): Layout {
  let hi = Math.max(...ks.map(k => k.h))
  let lo = Math.min(...ks.map(k => k.l))
  if (hi === lo) { hi += 1; lo -= 1 }
  const plotH = h - PAD_TOP - PAD_BOTTOM
  const step = w / ks.length
  return {
    hi, lo,
    y: p => PAD_TOP + ((hi - p) / (hi - lo)) * plotH,
    x: i => Math.floor(i * step + step / 2),
    bodyW: Math.max(2, Math.floor(step * 0.6)),
  }
}

/** Simple moving average; null until `period` values are available. */
export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = []
  let sum = 0
  values.forEach((v, i) => {
    sum += v
    if (i >= period) sum -= values[i - period]
    out.push(i >= period - 1 ? sum / period : null)
  })
  return out
}

/**
 * Draw the last VISIBLE candles on a black canvas, with a MA(20) line and
 * volume bars. Pass extra leading candles so the MA starts at the left edge.
 * The glasses show 16 levels of green: up candles are solid bright, down
 * candles a dim outline, MA and volume dimmer still.
 */
export function drawChart(all: Candle[]): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = CHART_W
  cv.height = CHART_H
  const g = cv.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, CHART_W, CHART_H)
  if (!all.length) return cv
  const ma = sma(all.map(k => k.c), MA_PERIOD).slice(-VISIBLE)
  const ks = all.slice(-VISIBLE)
  const L = layout(ks)

  // Volume bars along the bottom strip.
  const vmax = Math.max(...ks.map(k => k.v)) || 1
  g.fillStyle = '#121212'
  ks.forEach((k, i) => {
    const vh = Math.max(1, Math.round((k.v / vmax) * (VOL_H - 4)))
    g.fillRect(L.x(i) - Math.floor(L.bodyW / 2), CHART_H - vh, L.bodyW, vh)
  })

  ks.forEach((k, i) => {
    const x = L.x(i)
    const up = k.c >= k.o
    g.strokeStyle = up ? '#fff' : '#888'
    g.beginPath()
    g.moveTo(x + 0.5, L.y(k.h))
    g.lineTo(x + 0.5, L.y(k.l))
    g.stroke()
    const top = L.y(Math.max(k.o, k.c))
    const bh = Math.max(1, Math.abs(L.y(k.o) - L.y(k.c)))
    const left = x - Math.floor(L.bodyW / 2)
    if (up) {
      g.fillStyle = '#fff'
      g.fillRect(left, top, L.bodyW, bh)
    } else {
      g.fillStyle = '#000'
      g.fillRect(left, top, L.bodyW, bh)
      g.strokeRect(left + 0.5, top + 0.5, L.bodyW - 1, Math.max(0, bh - 1))
    }
  })

  // MA(20) line.
  g.strokeStyle = '#2a2a2a'
  g.lineWidth = 2
  g.beginPath()
  let started = false
  ma.forEach((m, i) => {
    if (m == null) return
    const y = Math.min(Math.max(L.y(m), 0), CHART_H - VOL_H)
    if (started) g.lineTo(L.x(i), y)
    else { g.moveTo(L.x(i), y); started = true }
  })
  g.stroke()
  g.lineWidth = 1

  // Last price as a dashed line across the plot.
  const last = ks[ks.length - 1].c
  g.setLineDash([3, 3])
  g.strokeStyle = '#aaa'
  g.beginPath()
  g.moveTo(0, Math.round(L.y(last)) + 0.5)
  g.lineTo(CHART_W, Math.round(L.y(last)) + 0.5)
  g.stroke()
  g.setLineDash([])

  const img = g.getImageData(0, 0, CHART_W, CHART_H)
  quantize(img.data)
  g.putImageData(img, 0, 0)
  return cv
}

/**
 * Grey levels the chart is snapped to. Canvas anti-aliasing produces dozens
 * of greys, which LZ4 (used for image transfer) compresses poorly; a handful
 * of flat levels shrinks the payload. Dark levels stay very dark because the
 * glasses lift mid greys a lot.
 */
export const LEVELS = [0x00, 0x12, 0x2a, 0x88, 0xff]

/** Nearest allowed grey level. */
export function snapLevel(v: number): number {
  let best = LEVELS[0]
  for (const l of LEVELS) if (Math.abs(l - v) < Math.abs(best - v)) best = l
  return best
}

/** Snap every pixel of RGBA data to a grey level, in place. */
export function quantize(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const v = snapLevel(Math.max(data[i], data[i + 1], data[i + 2]))
    data[i] = data[i + 1] = data[i + 2] = v
    data[i + 3] = 255
  }
}

/** Cheap content hash so unchanged tiles are not resent. */
export function hashBytes(bytes: ArrayLike<number>): string {
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193)
  return `${bytes.length}:${(h >>> 0).toString(16)}`
}

/** Encode the chart canvas as PNG bytes for the glasses. */
export async function chartPng(chart: HTMLCanvasElement): Promise<number[]> {
  const blob: Blob = await new Promise((resolve, reject) =>
    chart.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  )
  return Array.from(new Uint8Array(await blob.arrayBuffer()))
}
