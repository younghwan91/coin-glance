# Store listing

Copy for the Even Hub developer portal. Limits come from `evenhub create --help`: name 1–20 characters, tagline 1–50, description 1–2000. Icon is a 24×24 PNG drawn in 2×2 pixel blocks; every visible pixel must be opaque #F4F4F4.

## Assets

| File | Use |
|---|---|
| `icon.png` | App icon: 24×24, candles in opaque #F4F4F4 on transparent (the portal rejects anything else) |
| `icon-foreground.png`, `icon-background.png` | If the portal asks for foreground and background separately |
| `en/1-4*.png` | Screenshots for the English listing (simulator captures, 576×288) |
| `ko/1-4*.png` | Screenshots for the Korean listing (same screens, Korean candle names) |

## English

**Name:** Coin Glance

**Tagline:** Crypto candle charts at a glance

**Description:**

Candle charts for your crypto watchlist, right in your field of view.

- Swipe up or down to flip between coins.
- Tap to change the timeframe: 1m, 5m, 15m, 1h, 4h, 1d, 1w.
- Long press for an overview of every coin with its price and 24h change. Swipe to pick one, tap to open its chart.
- Each chart shows a 20-period moving average and volume, and refreshes every 15 seconds while the app is open.
- Edit your watchlist (up to 20 coins) on the phone screen. The app remembers the coin and timeframe you last viewed.

No account, API key or sign-up. Prices are public Binance USDT-M futures market data, fetched directly by your phone. The app does not collect or send any personal data.

Market data may be unavailable in regions where Binance is restricted. Coin Glance shows information only and is not investment advice. Not affiliated with Binance.

**Release notes (0.3.1):** First public release: candle charts with MA(20) and volume, seven timeframes, and a watchlist overview.

## 한국어

**이름:** Coin Glance

**한 줄 소개:** 안경으로 보는 코인 캔들 차트

**설명:**

관심 코인의 캔들 차트를 시야 안에서 바로 봅니다.

- 위아래로 쓸어 코인을 바꿉니다.
- 탭하면 기간이 바뀝니다: 1분봉, 5분봉, 15분봉, 1시간봉, 4시간봉, 일봉, 주봉.
- 길게 누르면 전체 코인의 가격과 24시간 등락률을 한눈에 봅니다. 쓸어서 고르고 탭하면 그 코인 차트가 열립니다.
- 차트에는 20봉 이동평균선과 거래량이 함께 나오고, 앱을 켜 둔 동안 15초마다 갱신됩니다.
- 관심 코인(최대 20개)은 폰 화면에서 편집합니다. 마지막으로 본 코인과 기간을 기억합니다.

계정, API 키, 가입이 필요 없습니다. 시세는 바이낸스 USDT-M 선물 공개 시세이며, 폰이 직접 받아 옵니다. 앱은 개인정보를 수집하거나 전송하지 않습니다.

바이낸스 이용이 제한된 지역에서는 시세가 나오지 않을 수 있습니다. Coin Glance는 정보 제공용이며 투자 조언이 아닙니다. 바이낸스와 관련이 없습니다.

**릴리스 노트 (0.3.1):** 첫 공개 버전: 이동평균선·거래량이 있는 캔들 차트, 7개 기간, 관심 코인 한눈에 보기.

## Permissions

| Permission | Why |
|---|---|
| `network` → `https://fapi.binance.com` | Reads public candle and 24h price data. No other domain is contacted. |

## Privacy policy

See [`../PRIVACY.md`](../PRIVACY.md).
