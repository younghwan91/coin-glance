import {
  waitForEvenAppBridge,
  TextContainerProperty,
  ImageContainerProperty,
  CreateStartUpPageContainer,
  RebuildPageContainer,
  TextContainerUpgrade,
  ImageRawDataUpdate,
  ImageRawDataUpdateResult,
  OsEventTypeList,
} from '@evenrealities/even_hub_sdk'
import { fetchCandles, fetchTicker, symbolExists, INTERVALS, intervalLabel, type Ticker } from './binance'
import {
  drawChart, tilePng, tileOrigin, hashBytes,
  SCREEN_W, HEADER_H, TILE_W, TILE_H, TILE_COUNT, FOOTER_Y, VISIBLE, MA_PERIOD,
} from './chart'
import { fmtAmount, fmtPrice } from './format'
import { fmtPct, overviewText } from './overview'
import {
  STORAGE_KEY, MAX_WATCHLIST, addSymbol, baseOf, cycle, normalizeSymbol, parseWatchlist, removeSymbol,
} from './watchlist'
import { VIEW_KEY, parseView } from './view'
import { renderPhone } from './phone'

const HEADER_ID = 1
const TILE_ID0 = 10
const LIST_ID = 2
const FOOTER_ID = 3
const TILES = Array.from({ length: TILE_COUNT }, (_, i) => i)
const REFRESH_MS = 15_000

const bridge = await waitForEvenAppBridge()
const load = (k: string) => bridge.getLocalStorage(k).catch(() => null)

let watchlist = parseWatchlist(await load(STORAGE_KEY))
const saved = parseView(await load(VIEW_KEY), watchlist, INTERVALS)
let coin = saved.coin
let interval = saved.interval
let mode: 'chart' | 'overview' = 'chart'
let cursor = 0
const tickers = new Map<string, Ticker>()

function saveView() {
  bridge.setLocalStorage(VIEW_KEY, JSON.stringify({ symbol: watchlist[coin], interval: INTERVALS[interval] })).catch(() => {})
}

// ---- pages ----------------------------------------------------------------
// Chart page: text header, one row of image tiles, text footer. Image sends are
// the slow part on hardware (each holds the link ~100 ms plus BLE transfer), so
// the chart uses as few tiles as fit and the 24h stats go in text.
// Overview page: one full-screen text container listing the watchlist.

function chartPage() {
  const header = new TextContainerProperty({
    xPosition: 0, yPosition: 0, width: SCREEN_W, height: HEADER_H,
    borderWidth: 0, paddingLength: 4,
    containerID: HEADER_ID, containerName: 'hdr',
    content: 'Coin Glance', isEventCapture: 1,
  })
  const footer = new TextContainerProperty({
    xPosition: 0, yPosition: FOOTER_Y, width: SCREEN_W, height: 288 - FOOTER_Y,
    borderWidth: 0, paddingLength: 4,
    containerID: FOOTER_ID, containerName: 'ftr', content: '',
  })
  const tiles = TILES.map(i => {
    const { x, y } = tileOrigin(i)
    return new ImageContainerProperty({
      xPosition: x, yPosition: HEADER_H + y, width: TILE_W, height: TILE_H,
      containerID: TILE_ID0 + i, containerName: `t${i}`,
    })
  })
  return { containerTotalNum: 2 + TILE_COUNT, textObject: [header, footer], imageObject: tiles }
}

function overviewPage(content: string) {
  const list = new TextContainerProperty({
    xPosition: 0, yPosition: 0, width: SCREEN_W, height: 288,
    borderWidth: 0, paddingLength: 4,
    containerID: LIST_ID, containerName: 'list',
    content, isEventCapture: 1,
  })
  return { containerTotalNum: 1, textObject: [list] }
}

await bridge.createStartUpPageContainer(new CreateStartUpPageContainer(chartPage()))

/** Hash of the PNG last sent to each tile; unchanged tiles are not resent. */
const lastSent = new Map<number, string>()

function setText(id: number, name: string, content: string) {
  return bridge.textContainerUpgrade(new TextContainerUpgrade({ containerID: id, containerName: name, content }))
}

// ---- rendering ------------------------------------------------------------
// Renders are serialized; a request that arrives mid-render runs once after.

let rendering = false
let again = false
async function render(): Promise<void> {
  if (rendering) { again = true; return }
  rendering = true
  try {
    do {
      again = false
      if (mode === 'chart') await renderChart()
      else await renderOverview()
    } while (again)
  } finally {
    rendering = false
  }
}

function headerText(symbol: string, price: number | null, t: Ticker | null, label: string, pos: string) {
  const day = t ? `24h ${fmtPct(t.changePct)}` : ''
  return `${baseOf(symbol)}  ${price == null ? '...' : fmtPrice(price)}  ${day}   ${label}   ${pos}`
}

function footerText(t: Ticker | null) {
  if (!t) return ''
  return `24h  H ${fmtPrice(t.high)}   L ${fmtPrice(t.low)}   Vol ${fmtAmount(t.quoteVolume)} USDT`
}

async function renderChart() {
  const symbol = watchlist[coin]
  const iv = INTERVALS[interval]
  const pos = `${coin + 1}/${watchlist.length}`
  const label = intervalLabel(iv, navigator.language)
  const t0 = performance.now()
  const lap = () => Math.round(performance.now() - t0)
  try {
    // Text first, from cache, so a coin/timeframe change shows up at once.
    const cached = tickers.get(symbol) ?? null
    const quick = setText(HEADER_ID, 'hdr', headerText(symbol, cached?.last ?? null, cached, label, pos))
    const [ks, t] = await Promise.all([
      fetchCandles(symbol, iv, VISIBLE + MA_PERIOD - 1),
      fetchTicker(symbol).catch(() => null),
      quick,
    ])
    const tNet = lap()
    if (ks.length < 2) throw new Error('no data')
    if (t) tickers.set(symbol, t)
    const tk = t ?? cached
    await Promise.all([
      setText(HEADER_ID, 'hdr', headerText(symbol, ks[ks.length - 1].c, tk, label, pos)),
      setText(FOOTER_ID, 'ftr', footerText(tk)),
    ])
    const tText = lap()
    const chart = drawChart(ks)
    const pngs = await Promise.all(TILES.map(i => tilePng(chart, i)))
    const tEncode = lap()
    const sends: string[] = []
    for (const i of TILES) {
      const h = hashBytes(pngs[i])
      if (lastSent.get(i) === h) { sends.push('skip'); continue }
      const s0 = performance.now()
      const r = await bridge.updateImageRawData(new ImageRawDataUpdate({
        containerID: TILE_ID0 + i, containerName: `t${i}`, imageData: pngs[i],
      }))
      sends.push(String(Math.round(performance.now() - s0)))
      if (r === ImageRawDataUpdateResult.success) lastSent.set(i, h)
      else { lastSent.delete(i); console.warn('tile', i, r) }
    }
    const kb = (pngs.reduce((n, p) => n + p.length, 0) / 1024).toFixed(1)
    showPerf(`net ${tNet} · text ${tText - tNet} · encode ${tEncode - tText} · tiles ${sends.join('/')} (${kb}KB) · total ${lap()} ms`)
  } catch (e) {
    console.error('render failed', e)
    await setText(HEADER_ID, 'hdr', `${baseOf(symbol)}  ${label}   ${pos}   (no data - check network)`)
  }
}

async function refreshTickers() {
  const got = await Promise.allSettled(watchlist.map(fetchTicker))
  got.forEach(r => { if (r.status === 'fulfilled') tickers.set(r.value.symbol, r.value) })
}

async function renderOverview() {
  await refreshTickers()
  if (mode === 'overview') await setText(LIST_ID, 'list', overviewText(watchlist, tickers, cursor))
}

/** Move the overview cursor using cached prices, without waiting on the network. */
function drawCursor() {
  setText(LIST_ID, 'list', overviewText(watchlist, tickers, cursor))
}

async function showOverview() {
  mode = 'overview'
  cursor = coin
  await bridge.rebuildPageContainer(new RebuildPageContainer(overviewPage(overviewText(watchlist, tickers, cursor))))
  render()
}

async function showChart(index: number) {
  mode = 'chart'
  coin = index
  saveView()
  lastSent.clear()
  await bridge.rebuildPageContainer(new RebuildPageContainer(chartPage()))
  render()
}

// ---- input ----------------------------------------------------------------
// Chart:    swipe = prev/next coin, tap = timeframe, long press = overview.
// Overview: swipe = move cursor, tap = open that coin, long press = back.
// Double tap always exits.

const typeOf = (e?: { eventType?: OsEventTypeList }) =>
  e ? (e.eventType ?? OsEventTypeList.CLICK_EVENT) : null

bridge.onEvenHubEvent(ev => {
  const s = typeOf(ev.sysEvent)
  const t = typeOf(ev.textEvent)
  const is = (x: OsEventTypeList) => s === x || t === x
  if (is(OsEventTypeList.DOUBLE_CLICK_EVENT)) { bridge.shutDownPageContainer(1); return }
  if (is(OsEventTypeList.FOREGROUND_ENTER_EVENT)) { render(); return }
  const up = is(OsEventTypeList.SCROLL_TOP_EVENT)
  const down = is(OsEventTypeList.SCROLL_BOTTOM_EVENT)

  if (mode === 'chart') {
    if (is(OsEventTypeList.LONG_PRESS_EVENT)) { showOverview(); return }
    if (is(OsEventTypeList.CLICK_EVENT)) { interval = cycle(interval, 1, INTERVALS.length); saveView(); render(); return }
    if (up || down) { coin = cycle(coin, up ? -1 : 1, watchlist.length); saveView(); render() }
    return
  }
  if (is(OsEventTypeList.LONG_PRESS_EVENT)) { showChart(coin); return }
  if (is(OsEventTypeList.CLICK_EVENT)) { showChart(cursor); return }
  if (up || down) { cursor = cycle(cursor, up ? -1 : 1, watchlist.length); drawCursor() }
})

// ---- phone page -----------------------------------------------------------

/** Last render's timings, shown on the phone page to diagnose slowness on hardware. */
function showPerf(text: string) {
  const el = document.getElementById('perf')
  if (el) el.textContent = text
  console.log('perf', text)
}

async function save(next: string[]) {
  const current = watchlist[coin]
  watchlist = next
  coin = Math.max(0, watchlist.indexOf(current))
  cursor = Math.min(cursor, watchlist.length - 1)
  await bridge.setLocalStorage(STORAGE_KEY, JSON.stringify(watchlist))
  saveView()
  drawPhone()
  render()
}

function drawPhone() {
  renderPhone(document.getElementById('app')!, {
    list: watchlist,
    max: MAX_WATCHLIST,
    onRemove: s => save(removeSymbol(watchlist, s)),
    onAdd: async raw => {
      const s = normalizeSymbol(raw)
      if (!s) return 'Type a coin, e.g. BTC'
      if (watchlist.includes(s)) return `${baseOf(s)} is already on the list`
      if (watchlist.length >= MAX_WATCHLIST) return `Up to ${MAX_WATCHLIST} coins`
      if (!(await symbolExists(s).catch(() => false))) return `${s} isn't on Binance USDT-M futures`
      await save(addSymbol(watchlist, s))
      return null
    },
  })
}

drawPhone()
await render()
setInterval(render, REFRESH_MS)
