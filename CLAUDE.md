# coin-glance

Even Hub plugin for Even Realities G2: Binance USDT-M candle charts on the glasses, watchlist edited on the phone page. TypeScript + Vite, no backend.

## Commands

| Task | Command |
|---|---|
| Typecheck + tests | `npm run check` |
| Dev server (LAN) | `npm run dev` |
| Simulator | `npm run simulate` (headless: `xvfb-run -a node node_modules/@evenrealities/evenhub-simulator/bin/index.js http://127.0.0.1:5173 --automation-port 9898`) |
| Package | `npm run pack` → `coin-glance.ehpk` |
| Upload build | `npx evenhub upload coin-glance.ehpk -m "<changelog>"` (needs `npx evenhub login`) |

Simulator automation: `GET /api/screenshot/glasses`, `POST /api/input {"action":"up|down|click|double_click|long_press"}`, `GET /api/console`.

## Git Flow

| Branch | Purpose | Merge style |
|---|---|---|
| `main` | Released builds only, no direct commits | `release/x.y.z` → PR, merge commit, then tag `vx.y.z` and attach the `.ehpk` to a GitHub release |
| `develop` | Integration | feature/fix PRs squash-merge here |
| `feature/xxx`, `fix/xxx`, `chore/xxx`, `docs/xxx` | Work | PR to `develop`, `--squash` |
| `hotfix/xxx` | Urgent fix from `main` | PR to `main` (merge commit), then merge `main` back into `develop` |

Both `main` and `develop` are protected by rulesets: PR only, CI `check` must pass on an up-to-date branch.

## Rules

- Bump `version` in both `app.json` and `package.json` (a test checks they match) on each release branch.
- Glasses assets and screenshots are greyscale; the device lifts mid greys a lot, so dim chart elements use very dark greys (`#121212`, `#2a2a2a`).
- The only network origin is `https://fapi.binance.com`; adding another needs `app.json` whitelist, `docs/PRIVACY.md` and `docs/store/LISTING.md` updates.
- Keep the "not investment advice" disclaimer on the phone page (Even Hub bars financial-advice apps). Binance's terms restrict paid or ad-supported use of its market data without written consent — don't add payments or ads on top of Binance data.

## Branches (git flow)

- Work PRs (`feat/`, `fix/`, `docs/`, `chore/`) target `develop` and squash-merge.
- `main` takes only `release/x.y.z` (merge commit, then tag `vx.y.z`) and `hotfix/` (then merge `main` back into `develop`).
- Both branches are protected by rulesets ("main via PR", "develop via PR"), with strict status checks; direct pushes are rejected.
