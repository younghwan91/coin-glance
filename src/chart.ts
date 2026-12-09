import type { Candle } from './binance'
import { fmtPrice } from './format'

// Glasses canvas is 576x288. A text header takes the top; the chart below is
// split into a 2x2 grid because one image container is at most 288x144.
export const SCREEN_W = 576
export const HEADER_H = 40
export const CHART_H = 248
export const TILE_W = 288
export const TILE_H = 124
const PAD_TOP = 6
const PAD_BOTTOM = 6
const LABEL_W = 70

export type Layout = { hi: number; lo: number; y: (p: number) => number; x: (i: number) => number; bodyW: number }

/** Price-to-pixel mapping for a set of candles. Flat ranges don't divide by zero. */
export function layout(ks: Candle[], w = SCREEN_W, h = CHART_H): Layout {
  let hi = Math.max(...ks.map(k => k.h))
  let lo = Math.min(...ks.map(k => k.l))
  if (hi === lo) { hi += 1; lo -= 1 }
  const plotH = h - PAD_TOP - PAD_BOTTOM
  const step = (w - LABEL_W) / ks.length
  return {
    hi, lo,
    y: p => PAD_TOP + ((hi - p) / (hi - lo)) * plotH,
    x: i => Math.floor(i * step + step / 2),
    bodyW: Math.max(2, Math.floor(step * 0.6)),
  }
}

/**
 * Draw candles on a black canvas. The glasses show 16 levels of green, so
 * up candles are solid bright, down candles are a dim outline.
 */
export function drawChart(ks: Candle[]): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = SCREEN_W
  cv.height = CHART_H
  const g = cv.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, SCREEN_W, CHART_H)
  if (!ks.length) return cv
  const L = layout(ks)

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

  // Last price as a dashed line across the plot.
  const last = ks[ks.length - 1].c
  g.setLineDash([3, 3])
  g.strokeStyle = '#aaa'
  g.beginPath()
  g.moveTo(0, Math.round(L.y(last)) + 0.5)
  g.lineTo(SCREEN_W - LABEL_W, Math.round(L.y(last)) + 0.5)
  g.stroke()
  g.setLineDash([])

  // High / mid / low labels on the right.
  g.fillStyle = '#fff'
  g.font = '16px sans-serif'
  for (const p of [L.hi, (L.hi + L.lo) / 2, L.lo]) {
    const ty = Math.min(CHART_H - 4, Math.max(14, L.y(p) + 5))
    g.fillText(fmtPrice(p), SCREEN_W - LABEL_W + 6, ty)
  }
  return cv
}

/** Top-left corner of tile `i` (0..3, row-major) inside the chart canvas. */
export function tileOrigin(i: number): { x: number; y: number } {
  return { x: (i % 2) * TILE_W, y: Math.floor(i / 2) * TILE_H }
}

/** Cut tile `i` out of the chart and encode it as PNG bytes for the glasses. */
export async function tilePng(chart: HTMLCanvasElement, i: number): Promise<number[]> {
  const t = document.createElement('canvas')
  t.width = TILE_W
  t.height = TILE_H
  const { x, y } = tileOrigin(i)
  t.getContext('2d')!.drawImage(chart, x, y, TILE_W, TILE_H, 0, 0, TILE_W, TILE_H)
  const blob: Blob = await new Promise((resolve, reject) =>
    t.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  )
  return Array.from(new Uint8Array(await blob.arrayBuffer()))
}
