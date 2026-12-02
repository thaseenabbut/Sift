import os
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from rich import print

from src.api.routes import router
from src.cache.redis_manager import RedisManager
from src.embeddings.model import load_embedding_model
from src.rate_limit.ratelimiter import RedisRateLimiter
from storage.mongodb import DatabaseManager
from storage.vectordb import VectorDB

redis_manager = RedisManager()
db_manager = DatabaseManager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[bold green][API STARTUP][/bold green] Sift API is starting")
    
    redis_client = await redis_manager.connect_redis()
    app.state.redis_manager = redis_manager
    if redis_client is None:
        print("[bold yellow][WARNING][/bold yellow] Redis connection failed. Rate limiting will be disabled.")
        app.state.search_rate_limiter = None
        app.state.overview_rate_limiter = None
        app.state.rate_limiter = None
    else:
        app.state.search_rate_limiter = RedisRateLimiter(
            redis_client,
            max_tokens=60,
            refill_rate=1,
            interval=1,
            key_prefix="sift:ratelimit:search:",
        )
        app.state.overview_rate_limiter = RedisRateLimiter(
            redis_client,
            max_tokens=10,
            refill_rate=1,
            interval=6,
            key_prefix="sift:ratelimit:overview:",
        )
        app.state.rate_limiter = app.state.search_rate_limiter
        
    app.state.embedding_model = load_embedding_model()
    await db_manager.connect_and_init()
    app.state.vector_db = VectorDB()
    print("[bold green][API READY][/bold green] Sift API is accepting requests on port 8000")
    yield
    
    print("[bold red][API SHUTDOWN][/bold red] Sift API is shutting down")
    await redis_manager.close_redis()
    await db_manager.close_connection()


app = FastAPI(
    title="Sift API",
    description="API for Sift Search Engine",
    version="0.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://siftsearch.xyz",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8080)),  # noqa: PLW1508
        reload=False
    )
