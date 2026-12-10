import { baseOf } from './watchlist'

export const DISCLAIMER =
  'Prices: Binance USDT-M futures public market data, fetched by this phone. Information only, not investment advice.'

export type PhoneProps = {
  list: string[]
  max: number
  onRemove: (symbol: string) => void
  /** Returns an error message to show, or null on success. */
  onAdd: (raw: string) => Promise<string | null>
}

/** The companion page on the phone: edit the watchlist the glasses cycle through. */
export function renderPhone(root: HTMLElement, p: PhoneProps): void {
  root.innerHTML = ''
  const h = el('h1', 'Coin Glance')
  const hint = el('p', 'Glasses: swipe up/down for coin, tap for timeframe, long press for the overview, double-tap to exit.', 'hint')

  const ul = el('ul')
  for (const s of p.list) {
    const li = el('li')
    li.append(el('span', baseOf(s)))
    const x = el('button', 'Remove', 'remove') as HTMLButtonElement
    x.disabled = p.list.length <= 1
    x.onclick = () => p.onRemove(s)
    li.append(x)
    ul.append(li)
  }

  const form = el('form') as HTMLFormElement
  const input = el('input') as HTMLInputElement
  input.placeholder = 'Add coin (e.g. DOGE)'
  input.autocapitalize = 'characters'
  input.autocomplete = 'off'
  const add = el('button', 'Add') as HTMLButtonElement
  add.type = 'submit'
  const msg = el('p', `${p.list.length}/${p.max}`, 'msg')
  form.append(input, add)
  form.onsubmit = async e => {
    e.preventDefault()
    add.disabled = true
    const err = await p.onAdd(input.value)
    add.disabled = false
    if (err) msg.textContent = err
    else input.value = ''
  }

  const legal = el('p', DISCLAIMER, 'legal')
  const perf = el('p', '', 'legal')
  perf.id = 'perf'
  root.append(h, hint, ul, form, msg, legal, perf)
}

function el(tag: string, text?: string, cls?: string): HTMLElement {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  if (cls) e.className = cls
  return e
}
