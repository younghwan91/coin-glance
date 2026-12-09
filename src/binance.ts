export type Candle = { o: number; h: number; l: number; c: number }

const BASE = 'https://fapi.binance.com'
export const INTERVALS = ['15m', '1h', '4h', '1d'] as const
export type Interval = (typeof INTERVALS)[number]

/** Binance kline rows are [openTime, open, high, low, close, ...] as strings. */
export function parseKlines(rows: unknown): Candle[] {
  if (!Array.isArray(rows)) throw new Error('unexpected klines response')
  return rows.map(r => {
    const [, o, h, l, c] = r as string[]
    return { o: +o, h: +h, l: +l, c: +c }
  })
}

export async function fetchCandles(symbol: string, interval: Interval, limit = 72): Promise<Candle[]> {
  const url = `${BASE}/fapi/v1/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Binance ${res.status}`)
  return parseKlines(await res.json())
}

/** True when the symbol trades on USDT-M futures. */
export async function symbolExists(symbol: string): Promise<boolean> {
  const res = await fetch(`${BASE}/fapi/v1/ticker/price?symbol=${encodeURIComponent(symbol)}`)
  return res.ok
}
