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
