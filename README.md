# Coin Glance

Crypto candle charts on Even Realities G2 glasses. Keep a watchlist on your phone, flip through it on the glasses.

![Glasses display](docs/glasses.png)

- **Swipe up / down** — previous / next coin
- **Tap** — timeframe (15m → 1h → 4h → 1d)
- **Double-tap** — exit

Charts come from Binance USDT-M futures public candles and refresh every 15 seconds while the app is open. No account, API key or server.

## Run

```bash
npm install
npm run dev                                     # dev server on :5173
npm run simulate                                # desktop simulator
npx evenhub qr --url http://<your-lan-ip>:5173  # real glasses: scan in the Even Realities app (Developer Mode on)
```

Package: `npm run pack` → `coin-glance.ehpk`. Tests: `npm run check`.
