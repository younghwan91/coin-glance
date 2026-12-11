<div align="center">

# Coin Glance

**Even Realities G2 안경으로 보는 코인 캔들 차트.**

폰에서 관심 코인을 골라 두면 시야 안에서 차트를 넘겨 봅니다. 바이낸스 USDT-M 선물 공개 시세를 폰이 직접 받아 오므로 계정, API 키, 별도 서버가 필요 없습니다.

[![Release](https://img.shields.io/github/v/release/younghwan91/coin-glance)](https://github.com/younghwan91/coin-glance/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/younghwan91/coin-glance/ci.yml?branch=develop)](https://github.com/younghwan91/coin-glance/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

[Quick start](#quick-start) · [조작 방법](#조작-방법) · [개인정보 처리방침](docs/PRIVACY.md) · [스토어 등록 자료](docs/store/LISTING.md) · [English](README.md)

</div>

<p align="center">
  <img alt="Even Realities G2 안경에서 BTC 1시간봉, ETH 4시간봉, SOL 일봉 차트와 관심 코인 한눈에 보기를 전환하는 화면" src="docs/demo-ko.gif" width="576">
</p>

<p align="center"><sub>Even Realities G2 안경에서 코인을 넘기고, 시간봉을 바꾸고, 관심 코인을 한눈에 봅니다.</sub></p>

## Quick start

```bash
npm install
npm run dev      # 폰 설정 화면 + 앱 서버 (:5173)
npm run simulate # Even Hub 데스크톱 시뮬레이터 (다른 터미널에서 실행)
```

브라우저에 관심 코인 편집 화면이 열리고 G2 시뮬레이터에 실시간 BTC, ETH, SOL 차트가 나옵니다.

실제 G2 안경에서 보려면 Even Realities 앱에서 **개발자 모드**를 켜고 같은 네트워크의 QR 코드를 스캔하세요.

```bash
npx evenhub qr --url http://<your-lan-ip>:5173
```

## 주요 기능

- **MA(20)와 거래량이 들어간 캔들 차트**: 288×144 흑백 캔버스에 최근 48개 캔들을 5단계 명암으로 그립니다. 20봉 이동평균선과 거래량 막대, 현재가 점선도 함께 보여 줍니다.
- **24시간 시세 요약**: 차트 옆에 현재가, 24시간 등락률, 고가(`H`), 저가(`L`), 거래대금(`Vol`)을 표시합니다.
- **7개 시간봉**: `1m`, `5m`, `15m`, `1h`, `4h`, `1d`, `1w`를 지원합니다. 폰 언어가 한국어이면 안경 헤더에 `1분봉`부터 `주봉`까지 한국어로 나옵니다.
- **폰에서 관리하는 관심 코인**: 기본 `BTC`, `ETH`, `SOL`에 더해 바이낸스 USDT-M 선물 코인을 최대 20개까지 넣고 뺄 수 있습니다. 마지막으로 본 코인과 시간봉도 기억합니다.
- **배터리를 아끼는 갱신 주기**: 가격 텍스트는 15초마다, 차트 이미지는 60초마다 새로 그립니다. 조작 직후에는 앞뒤 코인과 다음 시간봉을 미리 받아 두고 2분간 입력이 없으면 다시 조작할 때까지 갱신을 멈춥니다.

<p align="center">
  <img alt="Even Realities G2 안경에 BTC 캔들 차트, MA(20), 거래량, 24시간 시세가 표시된 화면" src="docs/store/ko/1-chart-btc-1h.png" width="49%">
  <img alt="Even Realities G2 안경에 관심 코인 목록과 가격, 24시간 등락률이 표시된 화면" src="docs/store/ko/4-overview.png" width="49%">
</p>

<p align="center"><sub>왼쪽: MA(20), 거래량, 24시간 시세가 함께 나오는 캔들 차트. 오른쪽: 길게 눌러 여는 관심 코인 한눈에 보기.</sub></p>

## 조작 방법

| 동작 | 차트 화면 | 한눈에 보기 |
|---|---|---|
| **위·아래 스와이프** | 이전 / 다음 코인 | 커서 이동 |
| **탭** | 다음 시간봉 (`1m` → `1w`) | 선택한 코인 차트 열기 |
| **길게 누르기** | 관심 코인 한눈에 보기 | 차트로 돌아가기 |
| **두 번 탭** | 앱 종료 | 앱 종료 |

## 명령어

| 작업 | 명령어 |
|---|---|
| 타입 검사 및 테스트 | `npm run check` |
| 프로덕션 빌드 | `npm run build` |
| `.ehpk` 패키지 생성 | `npm run pack` |

## 주의 사항

- **정보 제공 목적**: Coin Glance는 투자 조언이 아닙니다.
- **바이낸스 공개 시세**: 폰이 `https://fapi.binance.com`에서 직접 시세를 가져오므로 바이낸스 접속이 제한된 지역에서는 시세가 나오지 않을 수 있습니다. Coin Glance는 바이낸스와 관련이 없습니다.
- **유료·광고 사용 제한**: 바이낸스 약관상 서면 동의 없이 시세 데이터를 유료로 제공하거나 광고와 결합해 배포할 수 없습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [개인정보 처리방침](docs/PRIVACY.md) | 폰 로컬 저장소, `fapi.binance.com` 권한, 추적 없음 |
| [스토어 등록 자료](docs/store/LISTING.md) | Even Hub 포털 문구(영문·국문), 아이콘 규격, 스크린샷 |
| [개발 가이드](CLAUDE.md) | 시뮬레이터 자동화 API, Git Flow 브랜치, 릴리스 규칙 |

## 기여

버그 제보나 기능 제안은 GitHub 이슈로 남겨 주세요. PR은 `develop` 브랜치를 대상으로 `npm run check`와 `npm run build`가 통과한 상태에서 보내 주시면 됩니다. 브랜치와 릴리스 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.

## License

[MIT](LICENSE)
