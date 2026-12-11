<div align="center">

# Coin Glance

**Crypto candle charts on Even Realities G2 glasses.**

Keep a watchlist on your phone, flip through charts in your field of view — public Binance USDT-M futures data with no account, API key, or server.

[![Release](https://img.shields.io/github/v/release/younghwan91/coin-glance)](https://github.com/younghwan91/coin-glance/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/younghwan91/coin-glance/ci.yml?branch=develop)](https://github.com/younghwan91/coin-glance/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

[Quick start](#quick-start) · [Controls](#controls) · [Privacy](docs/PRIVACY.md) · [Store kit](docs/store/LISTING.md) · [한국어](README.ko.md)

</div>

<p align="center">
  <img alt="Coin Glance cycling through BTC 1h, ETH 4h, SOL 1d candle charts and watchlist overview on Even Realities G2 glasses" src="docs/demo.gif" width="576">
</p>

<p align="center"><sub>Flip through coins, switch timeframes, and open the watchlist overview on Even Realities G2 glasses.</sub></p>

## Quick start

```bash
npm install
npm run dev      # companion phone page + app server on :5173
npm run simulate # Even Hub desktop simulator (run in a second terminal)
```

You will see the watchlist editor in your browser and the G2 simulator displaying live BTC, ETH, and SOL charts.

To run on real G2 glasses, enable **Developer Mode** in the Even Realities app and scan the QR code for your LAN address:

```bash
npx evenhub qr --url http://<your-lan-ip>:5173
```

## What you get

- **Candle charts with MA(20) and volume**: draws 48 candles on a 288×144 greyscale canvas snapped to 5 grey levels, with a 20-bar moving average, volume strip, and dashed last-price line.
- **24h market summary**: shows current price, 24h percentage change, high (`H`), low (`L`), and quote volume (`Vol`) beside the chart.
- **Seven timeframes**: cycles through `1m`, `5m`, `15m`, `1h`, `4h`, `1d`, and `1w` — automatically labeled in Korean (`1분봉`–`주봉`) when your phone uses a Korean locale.
- **Phone watchlist editor**: starts with `BTC`, `ETH`, and `SOL`; add or remove up to 20 Binance USDT-M futures coins on your phone and reopen on the coin and timeframe you last viewed.
- **Battery-aware refresh**: refreshes price text every 15 seconds, redraws the chart image every 60 seconds, preloads adjacent coins and the next timeframe after input, and pauses after 2 minutes of inactivity until you interact again.

<p align="center">
  <img alt="Coin Glance chart view on Even Realities G2 glasses showing BTC candles, MA(20), volume, and 24h stats" src="docs/glasses.png" width="49%">
  <img alt="Coin Glance watchlist overview on Even Realities G2 glasses showing coins, prices, and 24h change" src="docs/store/en/4-overview.png" width="49%">
</p>

<p align="center"><sub>Left: candle chart with MA(20), volume, and 24h summary. Right: watchlist overview opened with a long press.</sub></p>

## Controls

| Gesture | Chart view | Watchlist overview |
|---|---|---|
| **Swipe up / down** | Previous / next coin | Move cursor |
| **Tap** | Next timeframe (`1m` → `1w`) | Open selected coin |
| **Long press** | Open watchlist overview | Return to chart |
| **Double-tap** | Exit app | Exit app |

## Commands

| Task | Command |
|---|---|
| Typecheck and unit tests | `npm run check` |
| Production build | `npm run build` |
| Package `.ehpk` bundle | `npm run pack` |

## Caveats

- **Information only**: Coin Glance is not investment advice.
- **Public Binance data**: your phone fetches prices directly from `https://fapi.binance.com`, so market data may be unavailable in regions where Binance is restricted. Coin Glance is not affiliated with Binance.
- **No paid or ad-supported use**: Binance terms restrict paid or ad-supported redistribution of its market data without written consent.

## Docs

| Doc | What's inside |
|---|---|
| [Privacy policy](docs/PRIVACY.md) | Local phone storage, `fapi.binance.com` permission, and zero tracking |
| [Store listing](docs/store/LISTING.md) | Even Hub store copy (EN/KO), icon rules, and simulator screenshots |
| [Development guide](CLAUDE.md) | Simulator automation API, Git Flow branches, and release checklist |

## Contributing

Open an issue for bugs or suggestions, or send a pull request targeting `develop` with `npm run check` and `npm run build` passing. See [CLAUDE.md](CLAUDE.md) for branch and release rules.

## License

[MIT](LICENSE)
