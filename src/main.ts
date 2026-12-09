import {
  waitForEvenAppBridge,
  TextContainerProperty,
  ImageContainerProperty,
  CreateStartUpPageContainer,
  TextContainerUpgrade,
  ImageRawDataUpdate,
  ImageRawDataUpdateResult,
  OsEventTypeList,
} from '@evenrealities/even_hub_sdk'
import { fetchCandles, symbolExists, INTERVALS } from './binance'
import { drawChart, tilePng, tileOrigin, SCREEN_W, HEADER_H, TILE_W, TILE_H } from './chart'
import { fmtChange, fmtPrice } from './format'
import {
  STORAGE_KEY, MAX_WATCHLIST, addSymbol, baseOf, cycle, normalizeSymbol, parseWatchlist, removeSymbol,
} from './watchlist'
import { renderPhone } from './phone'

const HEADER_ID = 1
const TILE_ID0 = 10
const REFRESH_MS = 15_000

const bridge = await waitForEvenAppBridge()

let watchlist = parseWatchlist(await bridge.getLocalStorage(STORAGE_KEY).catch(() => null))
let coin = 0
let interval = 1 // 1h

// ---- glasses page ---------------------------------------------------------

const header = new TextContainerProperty({
  xPosition: 0, yPosition: 0, width: SCREEN_W, height: HEADER_H,
  borderWidth: 0, paddingLength: 4,
  containerID: HEADER_ID, containerName: 'hdr',
  content: 'Coin Glance', isEventCapture: 1,
})
const tiles = [0, 1, 2, 3].map(i => {
  const { x, y } = tileOrigin(i)
  return new ImageContainerProperty({
    xPosition: x, yPosition: HEADER_H + y, width: TILE_W, height: TILE_H,
    containerID: TILE_ID0 + i, containerName: `t${i}`,
  })
})
await bridge.createStartUpPageContainer(new CreateStartUpPageContainer({
  containerTotalNum: 1 + tiles.length, textObject: [header], imageObject: tiles,
}))

function setHeader(text: string) {
  return bridge.textContainerUpgrade(new TextContainerUpgrade({
    containerID: HEADER_ID, containerName: 'hdr', content: text,
  }))
}

// Renders are serialized; a request that arrives mid-render runs once after.
let rendering = false
let again = false
async function render(): Promise<void> {
  if (rendering) { again = true; return }
  rendering = true
  try {
    do {
      again = false
      await renderOnce()
    } while (again)
  } finally {
    rendering = false
  }
}

async function renderOnce() {
  const symbol = watchlist[coin]
  const iv = INTERVALS[interval]
  const pos = `${coin + 1}/${watchlist.length}`
  try {
    const ks = await fetchCandles(symbol, iv)
    if (ks.length < 2) throw new Error('no data')
    const last = ks[ks.length - 1].c
    await setHeader(`${baseOf(symbol)}  ${fmtPrice(last)}  ${fmtChange(ks[ks.length - 2].c, last)}   ${iv}   ${pos}`)
    const chart = drawChart(ks)
    for (let i = 0; i < tiles.length; i++) {
      const r = await bridge.updateImageRawData(new ImageRawDataUpdate({
        containerID: TILE_ID0 + i, containerName: `t${i}`, imageData: await tilePng(chart, i),
      }))
      if (r !== ImageRawDataUpdateResult.success) console.warn('tile', i, r)
    }
  } catch (e) {
    console.error('render failed', e)
    await setHeader(`${baseOf(symbol)}  ${iv}   ${pos}   (no data - check network)`)
  }
}

// ---- input ----------------------------------------------------------------
// Swipe up/down: previous/next coin. Tap: next interval. Double tap: exit.

const typeOf = (e?: { eventType?: OsEventTypeList }) =>
  e ? (e.eventType ?? OsEventTypeList.CLICK_EVENT) : null

bridge.onEvenHubEvent(ev => {
  const s = typeOf(ev.sysEvent)
  const t = typeOf(ev.textEvent)
  const is = (x: OsEventTypeList) => s === x || t === x
  if (is(OsEventTypeList.DOUBLE_CLICK_EVENT)) { bridge.shutDownPageContainer(1); return }
  if (is(OsEventTypeList.CLICK_EVENT)) { interval = cycle(interval, 1, INTERVALS.length); render(); return }
  if (is(OsEventTypeList.SCROLL_TOP_EVENT)) { coin = cycle(coin, -1, watchlist.length); render(); return }
  if (is(OsEventTypeList.SCROLL_BOTTOM_EVENT)) { coin = cycle(coin, 1, watchlist.length); render(); return }
  if (is(OsEventTypeList.FOREGROUND_ENTER_EVENT)) render()
})

// ---- phone page -----------------------------------------------------------

async function save(next: string[]) {
  const current = watchlist[coin]
  watchlist = next
  coin = Math.max(0, watchlist.indexOf(current))
  await bridge.setLocalStorage(STORAGE_KEY, JSON.stringify(watchlist))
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
