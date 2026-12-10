export type Candle = { o: number; h: number; l: number; c: number; v: number }
export type Ticker = {
  symbol: string; last: number; changePct: number
  high: number; low: number; quoteVolume: number
}

const BASE = 'https://fapi.binance.com'
export const INTERVALS = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'] as const
export type Interval = (typeof INTERVALS)[number]

/** Binance kline rows are [openTime, open, high, low, close, ...] as strings. */
export function parseKlines(rows: unknown): Candle[] {
  if (!Array.isArray(rows)) throw new Error('unexpected klines response')
  return rows.map(r => {
    const [, o, h, l, c, v] = r as string[]
    return { o: +o, h: +h, l: +l, c: +c, v: +v }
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

/** Parse one /fapi/v1/ticker/24hr object. */
export function parseTicker(j: unknown): Ticker {
  const t = j as Record<string, unknown>
  if (!t || typeof t.symbol !== 'string') throw new Error('unexpected ticker response')
  const n = (k: string) => +((t[k] as string | undefined) ?? NaN)
  return {
    symbol: t.symbol, last: n('lastPrice'), changePct: n('priceChangePercent'),
    high: n('highPrice'), low: n('lowPrice'), quoteVolume: n('quoteVolume'),
  }
}

/** 24h last price and change for one symbol. */
export async function fetchTicker(symbol: string): Promise<Ticker> {
  const res = await fetch(`${BASE}/fapi/v1/ticker/24hr?symbol=${encodeURIComponent(symbol)}`)
  if (!res.ok) throw new Error(`Binance ${res.status}`)
  return parseTicker(await res.json())
}

/** Korean candle names, shown when the phone's language is Korean. */
export const INTERVAL_LABELS: Record<Interval, string> = {
  '1m': '1분봉', '5m': '5분봉', '15m': '15분봉', '1h': '1시간봉', '4h': '4시간봉', '1d': '일봉', '1w': '주봉',
}

/** Header label for an interval: Korean candle name for `ko*` locales, else the code ("4h"). */
export function intervalLabel(iv: Interval, lang: string | undefined): string {
  return lang?.toLowerCase().startsWith('ko') ? INTERVAL_LABELS[iv] : iv
}
