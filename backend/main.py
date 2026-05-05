import asyncio
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from scraper import scrape_results

# In-memory cache so rapid refreshes don't hammer ECI
_cache: dict[str, Any] = {}
_cache_lock = asyncio.Lock()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm the cache on startup
    try:
        async with _cache_lock:
            _cache["data"] = await scrape_results()
    except Exception as exc:
        print(f"[startup] Initial scrape failed: {exc}")
    yield


app = FastAPI(title="TN Election Results 2026", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/results")
async def get_results():
    async with _cache_lock:
        try:
            data = await scrape_results()
            _cache["data"] = data
        except Exception as exc:
            # Return stale cache if available
            if "data" in _cache:
                return _cache["data"]
            raise HTTPException(
                status_code=502,
                detail=f"Scrape failed and no cached data available: {exc}",
            )
    return data


@app.get("/api/health")
async def health():
    return {"status": "ok", "cached": "data" in _cache}
