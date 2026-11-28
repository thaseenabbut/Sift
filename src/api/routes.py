import logging
import math
import time

from fastapi import APIRouter, HTTPException, Query, Request
from pymongo.errors import PyMongoError
from redis.exceptions import RedisError
from rich import print
from rich.markup import escape

from src.ai_overview.service import AIOverviewService
from src.api.schemas import AIOverviewResponse, SearchResponse
from src.ranker import bm25_parameters, proximity_weight
from src.rate_limit.ratelimiter import RedisRateLimiter
from src.search import search

router = APIRouter()
logger = logging.getLogger(__name__)


async def _enforce_rate_limit(
    rate_limiter: RedisRateLimiter | None,
    client_ip: str,
    label: str,
    query: str,
) -> None:
    if rate_limiter is None:
        return

    allowed = True
    remaining = 0
    retry_after = 0.0
    try:
        allowed = await rate_limiter.consume(client_ip)
        if not allowed:
            _, remaining, retry_after = await rate_limiter.check(client_ip)
    except RedisError:
        print(
            f"[bold red][{label} RATE LIMIT REDIS ERROR][/bold red] "
            "Redis unavailable; bypassing rate limiter"
        )
        return

    if not allowed:
        print(
            f"[bold red][{label} RATE LIMITED][/bold red] client={client_ip} "
            f'q="{escape(query)}" retry_after={math.ceil(retry_after)}s'
        )
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please try again later.",
            headers={
                "Retry-After": str(math.ceil(retry_after)),
                "X-RateLimit-Limit": str(rate_limiter.max_tokens),
                "X-RateLimit-Remaining": str(remaining),
            },
        )


@router.get("/search", response_model=SearchResponse)
async def get_search(
    request: Request,
    q: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
):
    started = time.perf_counter()
    query = q.strip()

    if not query:
        print("[bold yellow][SEARCH][/bold yellow] rejected an empty query")
        raise HTTPException(
            status_code=400,
            detail="Search query cannot be empty.",
        )

    rate_limiter = (
        getattr(request.app.state, "search_rate_limiter", None)
        or getattr(request.app.state, "rate_limiter", None)
    )
    client_ip = request.client.host if request.client else "unknown"
    await _enforce_rate_limit(rate_limiter, client_ip, "SEARCH", query)

    try:
        redis_manager = request.app.state.redis_manager
        results = await search(query, bm25_parameters, redis_manager, proximity_weight)

    except PyMongoError:
        logger.exception("Database error while processing search query.")
        raise HTTPException(
            status_code=503,
            detail="Search service is temporarily unavailable.",
        )

    except Exception:
        logger.exception("Unexpected error while processing search query.")
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while searching.",
        )

    if results is None:
        raise HTTPException(
            status_code=503,
            detail="Search index is not available.",
        )

    total = len(results)
    start = (page - 1) * page_size
    page_results = results[start : start + page_size]
    elapsed = time.perf_counter() - started

    return {
        "query": query,
        "count": len(results),
        "total": total,
        "page": page,
        "page_size": page_size,
        "time_taken": round(elapsed, 3),
        "results": page_results,
    }


@router.get("/overview", response_model=AIOverviewResponse)
async def get_ai_overview(
    request: Request,
    q: str = Query(..., min_length=1),
):
    query = q.strip()
    rate_limiter = getattr(request.app.state, "overview_rate_limiter", None)
    client_ip = request.client.host if request.client else "unknown"
    await _enforce_rate_limit(rate_limiter, client_ip, "OVERVIEW", query)

    vector_db = request.app.state.vector_db
    redis_manager = getattr(request.app.state, "redis_manager", None)
    ai_overview_service = AIOverviewService(
        vector_db=vector_db,
        redis_manager=redis_manager,
    )

    try:
        result = await ai_overview_service.generate_overview(q)
    except Exception:
        logger.exception("Unexpected error while generating AI Overview.")
        raise HTTPException(
            status_code=500,
            detail="AI Overview service is temporarily unavailable.",
        )

    return result
