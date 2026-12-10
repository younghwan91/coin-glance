import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Store rules from the Even Hub submission checklist and `evenhub create --help`.
const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'))
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

describe('app.json', () => {
  it('meets the store naming rules', () => {
    expect(app.name.length).toBeGreaterThan(0)
    expect(app.name.length).toBeLessThanOrEqual(20)
    expect(app.name).not.toMatch(/even/i)
    expect(app.package_id).toMatch(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/)
  })
  it('only reaches the Binance futures API', () => {
    const net = app.permissions.find((p: { name: string }) => p.name === 'network')
    expect(net.whitelist).toEqual(['https://fapi.binance.com'])
  })
  it('keeps the version in step with package.json', () => {
    expect(app.version).toBe(pkg.version)
  })
})
