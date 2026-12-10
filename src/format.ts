/** Price with precision that fits its magnitude: 50688, 3.42, 0.0001234. */
export function fmtPrice(p: number): string {
  if (!Number.isFinite(p)) return '-'
  if (Math.abs(p) >= 1000) return p.toFixed(0)
  if (Math.abs(p) >= 1) return p.toFixed(2)
  return p.toPrecision(4)
}

/** Signed percent change from `from` to `to`, e.g. "▲0.27%" / "▼1.40%". */
export function fmtChange(from: number, to: number): string {
  if (!from) return '-'
  const pct = (to / from - 1) * 100
  return `${pct >= 0 ? '▲' : '▼'}${Math.abs(pct).toFixed(2)}%`
}

/** Compact amount: 1234 -> "1.2K", 3.4e9 -> "3.4B". */
export function fmtAmount(v: number): string {
  if (!Number.isFinite(v)) return '-'
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  for (const [d, u] of units) if (Math.abs(v) >= d) return `${(v / d).toFixed(1)}${u}`
  return v.toFixed(0)
}
