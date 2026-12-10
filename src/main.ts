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
import { type Candle, type Interval, fetchCandles, fetchTicker, symbolExists, INTERVALS, intervalLabel, type Ticker } from './binance'
import {
  drawChart, chartPng, hashBytes,
  SCREEN_W, SCREEN_H, CHART_W, CHART_H, CHART_X, CHART_Y, INFO_X, VISIBLE, MA_PERIOD,
} from './chart'
import { fmtAmount, fmtPrice } from './format'
import { fmtPct, overviewText } from './overview'
import {
  STORAGE_KEY, MAX_WATCHLIST, addSymbol, baseOf, cycle, normalizeSymbol, parseWatchlist, removeSymbol,
} from './watchlist'
import { VIEW_KEY, parseView } from './view'
import { refreshAction, TICK_MS } from './refresh'
import { renderPhone } from './phone'

const INFO_ID = 1
const CHART_ID = 10
const LIST_ID = 2
/** Candles younger than this are reused instead of refetched. */
const CANDLE_MAX_AGE_MS = 10_000

const bridge = await waitForEvenAppBridge()
const load = (k: string) => bridge.getLocalStorage(k).catch(() => null)

let watchlist = parseWatchlist(await load(STORAGE_KEY))
const saved = parseView(await load(VIEW_KEY), watchlist, INTERVALS)
let coin = saved.coin
let interval = saved.interval
let mode: 'chart' | 'overview' = 'chart'
let cursor = 0
const tickers = new Map<string, Ticker>()
/** Last user input on the glasses or phone; drives prefetch and the idle pause. */
let lastInput = performance.now()
let paused = false
const touch = () => { lastInput = performance.now(); paused = false }

function saveView() {
  bridge.setLocalStorage(VIEW_KEY, JSON.stringify({ symbol: watchlist[coin], interval: INTERVALS[interval] })).catch(() => {})
}

// ---- pages ----------------------------------------------------------------
// Chart page: the chart as one image on the left, price and 24h stats as
// text on the right. Image sends are the slow part on hardware (each holds the
// link ~100 ms plus BLE transfer), so there is exactly one image per update.
// Overview page: one full-screen text container listing the watchlist.

function chartPage() {
  const info = new TextContainerProperty({
    xPosition: INFO_X, yPosition: 0, width: SCREEN_W - INFO_X, height: SCREEN_H,
    borderWidth: 0, paddingLength: 4,
    containerID: INFO_ID, containerName: 'info',
    content: 'Coin Glance', isEventCapture: 1,
  })
  const chart = new ImageContainerProperty({
    xPosition: CHART_X, yPosition: CHART_Y, width: CHART_W, height: CHART_H,
    containerID: CHART_ID, containerName: 'chart',
  })
  return { containerTotalNum: 2, textObject: [info], imageObject: [chart] }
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

/** Hash of the PNG last sent; an unchanged chart is not resent. */
let lastSent: string | null = null

/** Recent candles per symbol and interval, so switching back needs no fetch. */
const candles = new Map<string, { ks: Candle[]; at: number }>()
async function getCandles(symbol: string, iv: Interval): Promise<Candle[]> {
  const key = `${symbol}|${iv}`
  const hit = candles.get(key)
  if (hit && performance.now() - hit.at < CANDLE_MAX_AGE_MS) return hit.ks
  const ks = await fetchCandles(symbol, iv, VISIBLE + MA_PERIOD - 1)
  candles.set(key, { ks, at: performance.now() })
  return ks
}

/** 24h ticker, reused while younger than CANDLE_MAX_AGE_MS. */
const tickerAt = new Map<string, number>()
async function getTicker(symbol: string): Promise<Ticker | null> {
  const at = tickerAt.get(symbol)
  if (at != null && performance.now() - at < CANDLE_MAX_AGE_MS) return tickers.get(symbol) ?? null
  const t = await fetchTicker(symbol).catch(() => null)
  if (t) { tickers.set(symbol, t); tickerAt.set(symbol, performance.now()) }
  return t
}

/** Warm the cache for what a swipe or tap would show next. */
function prefetch() {
  const iv = INTERVALS[interval]
  const next: [string, Interval][] = [
    [watchlist[cycle(coin, 1, watchlist.length)], iv],
    [watchlist[cycle(coin, -1, watchlist.length)], iv],
    [watchlist[coin], INTERVALS[cycle(interval, 1, INTERVALS.length)]],
  ]
  for (const [s, i] of next) { getCandles(s, i).catch(() => {}); getTicker(s) }
}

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

function infoText(price: number | null, t: Ticker | null, pausedNote = false) {
  const symbol = watchlist[coin]
  const lines = [
    `${baseOf(symbol)}   ${coin + 1}/${watchlist.length}`,
    price == null ? '...' : fmtPrice(price),
    t ? `24h ${fmtPct(t.changePct)}` : '',
    intervalLabel(INTERVALS[interval], navigator.language),
  ]
  if (t) lines.push('', `H ${fmtPrice(t.high)}`, `L ${fmtPrice(t.low)}`, `Vol ${fmtAmount(t.quoteVolume)}`)
  if (pausedNote) lines.push('', 'paused - swipe')
  return lines.join('\n')
}

/** Show the new coin/timeframe at once from cache, before any network or image work. */
function quickInfo() {
  const symbol = watchlist[coin]
  const t = tickers.get(symbol) ?? null
  const ks = candles.get(`${symbol}|${INTERVALS[interval]}`)?.ks
  return setText(INFO_ID, 'info', infoText(ks ? ks[ks.length - 1].c : t?.last ?? null, t))
}

async function renderChart() {
  const symbol = watchlist[coin]
  const iv = INTERVALS[interval]
  const t0 = performance.now()
  const lap = () => Math.round(performance.now() - t0)
  try {
    const [ks, t] = await Promise.all([getCandles(symbol, iv), getTicker(symbol)])
    const tNet = lap()
    if (ks.length < 2) throw new Error('no data')
    // A newer request arrived while fetching: skip this frame, the next render draws it.
    if (again || symbol !== watchlist[coin] || iv !== INTERVALS[interval]) return
    await setText(INFO_ID, 'info', infoText(ks[ks.length - 1].c, t ?? tickers.get(symbol) ?? null))
    const tText = lap()
    const png = await chartPng(drawChart(ks))
    const tEncode = lap()
    const h = hashBytes(png)
    let send = 'skip'
    if (h !== lastSent && !again) {
      const s0 = performance.now()
      const r = await bridge.updateImageRawData(new ImageRawDataUpdate({
        containerID: CHART_ID, containerName: 'chart', imageData: png,
      }))
      send = String(Math.round(performance.now() - s0))
      if (r === ImageRawDataUpdateResult.success) lastSent = h
      else { lastSent = null; console.warn('chart send', r) }
    }
    showPerf(`net ${tNet} · text ${tText - tNet} · encode ${tEncode - tText} · image ${send} (${(png.length / 1024).toFixed(1)}KB) · total ${lap()} ms`)
    // Prefetch only right after the user moved; idle timer redraws don't need it.
    if (performance.now() - lastInput < 5_000) prefetch()
  } catch (e) {
    console.error('render failed', e)
    await setText(INFO_ID, 'info', `${baseOf(symbol)}\n${intervalLabel(iv, navigator.language)}\n\nno data -\ncheck network`)
  }
}

async function refreshTickers() {
  const got = await Promise.allSettled(watchlist.map(fetchTicker))
  got.forEach(r => { if (r.status === 'fulfilled') { tickers.set(r.value.symbol, r.value); tickerAt.set(r.value.symbol, performance.now()) } })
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
  lastSent = null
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
  touch()
  const s = typeOf(ev.sysEvent)
  const t = typeOf(ev.textEvent)
  const is = (x: OsEventTypeList) => s === x || t === x
  if (is(OsEventTypeList.DOUBLE_CLICK_EVENT)) { bridge.shutDownPageContainer(1); return }
  if (is(OsEventTypeList.FOREGROUND_ENTER_EVENT)) { render(); return }
  const up = is(OsEventTypeList.SCROLL_TOP_EVENT)
  const down = is(OsEventTypeList.SCROLL_BOTTOM_EVENT)

  if (mode === 'chart') {
    if (is(OsEventTypeList.LONG_PRESS_EVENT)) { showOverview(); return }
    if (is(OsEventTypeList.CLICK_EVENT)) { interval = cycle(interval, 1, INTERVALS.length); saveView(); quickInfo(); render(); return }
    if (up || down) { coin = cycle(coin, up ? -1 : 1, watchlist.length); saveView(); quickInfo(); render() }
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
  touch()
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

/** Price text only, from the 24h ticker: one small fetch and a cheap text send. */
async function refreshInfo(pausedNote = false) {
  if (mode !== 'chart' || rendering) return
  const symbol = watchlist[coin]
  const t = await getTicker(symbol)
  if (mode === 'chart' && symbol === watchlist[coin]) {
    await setText(INFO_ID, 'info', infoText(t?.last ?? null, t ?? tickers.get(symbol) ?? null, pausedNote))
  }
}

let tick = 0
setInterval(() => {
  tick++
  const act = refreshAction(tick, performance.now() - lastInput, paused)
  if (act === 'none') return
  if (act === 'pause') { paused = true; if (mode === 'chart') refreshInfo(true); return }
  if (mode === 'overview' || act === 'full') render()
  else refreshInfo()
}, TICK_MS)
