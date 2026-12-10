import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

// The Even Hub portal rejects an icon unless it is 24x24 and every visible
// pixel is opaque #F4F4F4 (the rest transparent), drawn in 2x2 blocks.

function decodeRgba(path: string): { w: number; h: number; px: Uint8Array } {
  const buf = readFileSync(path)
  let pos = 8
  let w = 0, h = 0, colorType = 0
  const idat: Buffer[] = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); colorType = data[9] }
    if (type === 'IDAT') idat.push(data)
    pos += 12 + len
  }
  if (colorType !== 6) throw new Error(`expected RGBA PNG, got color type ${colorType}`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = w * 4
  const px = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const cur = raw[y * (stride + 1) + 1 + x]
      const a = x >= 4 ? px[y * stride + x - 4] : 0
      const b = y > 0 ? px[(y - 1) * stride + x] : 0
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0
      const p = a + b - c
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]
      px[y * stride + x] = (cur + pred) & 0xff
    }
  }
  return { w, h, px }
}

describe('store icon', () => {
  const { w, h, px } = decodeRgba(new URL('../docs/store/icon.png', import.meta.url).pathname)
  it('is 24x24', () => expect([w, h]).toEqual([24, 24]))
  it('uses only opaque #F4F4F4 or fully transparent pixels, in 2x2 blocks', () => {
    let visible = 0
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const on = px[i + 3] !== 0
      if (on) { visible++; expect([...px.subarray(i, i + 4)]).toEqual([0xf4, 0xf4, 0xf4, 255]) }
      const j = ((y & ~1) * w + (x & ~1)) * 4
      expect(on).toBe(px[j + 3] !== 0)
    }
    expect(visible).toBeGreaterThan(0)
  })
})
