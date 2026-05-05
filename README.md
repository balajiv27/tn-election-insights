# TN Election Results 2026 — Live Dashboard

Real-time Tamil Nadu Assembly Election 2026 results scraped from ECI's official results portal.

## Stack
- **Backend**: Python 3.11 · FastAPI · httpx (async) · BeautifulSoup4 · lxml
- **Frontend**: React 18 · Vite · Recharts · Tailwind CSS

## Quick Start

### 1. Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Verify: `curl http://localhost:8000/api/results | python -m json.tool`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

> **Note**: The Vite dev server proxies `/api/*` to `http://localhost:8000`, so both servers must run simultaneously.

## Data Sources
All scraping happens server-side (Python). ECI does not set CORS headers, so browser-side fetching is intentionally blocked.

| Page | URL |
|------|-----|
| Party totals | `results.eci.gov.in/ResultAcGenMay2026/partywiseresult-S22.htm` |
| Constituencies (×12) | `results.eci.gov.in/ResultAcGenMay2026/statewiseS22{1-12}.htm` |

The 12 constituency pages are scraped **concurrently** via `asyncio.gather`. A 0.5s delay is not needed since gather is used once per refresh cycle (not in a loop). If ECI rate-limits, add `asyncio.sleep(0.5)` between page fetches in `scraper.py`.

## Features
- **Party Tally Bar** — stacked visual bar + recharts breakdown with won vs leading
- **Close Contests** — adjustable threshold slider, sorted by margin ascending
- **Counting Progress** — radial gauge + per-party won/leading mini bars  
- **Constituency Table** — sortable, filterable, color-coded margin rows, mini round progress bars
- **Auto-refresh** every 60 seconds with countdown timer + manual refresh button
