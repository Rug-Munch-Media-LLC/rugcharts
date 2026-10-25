# rugcharts

A token-intelligence frontend plus the FastAPI service behind it: give it a token
address and you get OHLCV candles, rug/volume-authenticity scoring, whale warnings,
AI signals and a live trade tape fed by a WebSocket (or the same chart payload as
JSON). It exists so the main app does not have to embed a charting library or a
provider SDK.

Two halves, one repo:

| half | stack | what it owns |
|---|---|---|
| `backend/` | FastAPI + Python 3.11 | provider calls, OHLCV, scoring, `/ws/trades` stream |
| `frontend/` | Vite 6 + React 19 + TypeScript + Tailwind 4 | the dashboard: charts, tape, compare, trending |

**Status:** beta · **Licence:** MIT, see [LICENSE](LICENSE).

Canonical: https://git.rugmunch.io/RugMunchMedia/rugcharts

## Quickstart

Python 3.11+ for the backend, Node 22 + npm for the frontend.

```bash
git clone https://git.rugmunch.io/RugMunchMedia/rugcharts.git
cd rugcharts
make install          # backend deps, editable
make dev              # uvicorn on :8000
```

Serving the frontend alongside it:

```bash
make dev-frontend     # :5173, vite dev server (proxies /api and /ws to :8000)
```

Frontend checks:

```bash
cd frontend
npm ci
npx tsc --noEmit
npx biome check .
npx vitest run --coverage
```

Compose builds both images:

```bash
docker compose up -d
```

Health check: `curl -s localhost:8000/health`; WebSocket stream:
`ws://localhost:8000/ws/trades/solana/<pair_address>`.

## What it does

- **Chart generation.** `app/chart_generator.py` turns OHLCV rows into a rendered
  chart payload; the caller gets an image/JSON, not a JS widget.
- **Trade stream.** `app/ws/trades.py` serves `/ws/trades/{chain}/{pair_address}`:
  one poller task per pair, fanned out to every subscriber, stopped when the last
  one disconnects. `frontend/src/components/rugcharts/LiveTradeTape.tsx` consumes
  that route (path params, not a query string) and normalises each frame through
  `frontend/src/services/tradeStream.ts`.
- **Provider isolation.** `app/databus/` is the only place that talks to market
  data providers; routers never call out directly.
- **Frontend.** A React 19 SPA built with Vite: `frontend/src/{pages,components,
  services}`. `services/rugchartsApi.ts` is the only module allowed to call the
  backend (enforced by `src/__tests__/noDeadEndpoints.test.ts`).

## How it is put together

```
backend/app/
  main.py            FastAPI app, health, lifespan
  routers/rugcharts  chart endpoints
  ws/trades          WebSocket trade feed
  chart_generator    rendering
  databus/           provider calls and caching
frontend/src/
  pages/             Landing, Search, TokenDetail, Trending
  components/        chart, tape, risk, compare, trending widgets
  services/          typed API client + WebSocket frame normalisation
```

## Configuration

There is no `.env.example`; configuration is read from the environment and
compose passes it through.

| Variable | Purpose |
|---|---|
| `PORT` | backend port, default 8000 |
| `REDIS_URL` | optional cache for provider responses |
| `CORS_ORIGINS` | allowed browser origins |

## Known limits

- Rendering is CPU work on the request path. A burst of charts will queue.
- Historical depth depends entirely on what the upstream provider returns; there
  is no local OHLCV store.
- The live tape shows the aggregated/whale stream the backend exposes; it is not
  an exchange-grade per-tick tape.

## Licence

MIT.
