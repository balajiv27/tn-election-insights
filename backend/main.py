import asyncio
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from scraper import scrape_results

_cache: dict[str, Any] = {}
_cache_lock = asyncio.Lock()


@asynccontextmanager
async def lifespan(app: FastAPI):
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
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/results")
async def get_results():
    async with _cache_lock:
        if "data" not in _cache:
            raise HTTPException(status_code=503, detail="Data not yet loaded — server is starting up")
        return _cache["data"]


@app.post("/api/results/refresh")
async def refresh_results():
    async with _cache_lock:
        try:
            _cache["data"] = await scrape_results()
        except Exception as exc:
            if "data" in _cache:
                return {"status": "error", "detail": str(exc), "last_updated": _cache["data"]["last_updated"]}
            raise HTTPException(status_code=502, detail=f"Scrape failed: {exc}")
    return {"status": "refreshed", "last_updated": _cache["data"]["last_updated"]}


@app.get("/api/health")
async def health():
    return {"status": "ok", "cached": "data" in _cache}
