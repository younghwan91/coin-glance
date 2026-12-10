# Coin Glance

Crypto candle charts on Even Realities G2 glasses. Keep a watchlist on your phone, flip through it on the glasses.

![Glasses display](docs/glasses.png)

- **Swipe up / down** — previous / next coin
- **Tap** — timeframe (1분봉 → 5분봉 → 15분봉 → 1시간봉 → 4시간봉 → 일봉 → 주봉)
- **Long press** — watchlist overview with 24h change; swipe to pick, tap to open
- **Double-tap** — exit

Charts show a 20-bar moving average and volume. The app reopens on the coin and timeframe you last looked at.

Charts come from Binance USDT-M futures public candles and refresh every 15 seconds while the app is open. No account, API key or server.

## Run

```bash
npm install
npm run dev                                     # dev server on :5173
npm run simulate                                # desktop simulator
npx evenhub qr --url http://<your-lan-ip>:5173  # real glasses: scan in the Even Realities app (Developer Mode on)
```

Package: `npm run pack` → `coin-glance.ehpk`. Tests: `npm run check`.
