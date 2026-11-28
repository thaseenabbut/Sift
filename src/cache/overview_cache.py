import hashlib
import os

from rich import print

from src.api.schemas import AIOverviewResponse


def _resolve_default_ttl() -> int:
    raw = os.getenv("OVERVIEW_CACHE_TTL")
    if not raw:
        return 3600
    try:
        ttl = int(raw)
    except ValueError:
        return 3600
    return ttl if ttl > 0 else 3600


DEFAULT_OVERVIEW_CACHE_TTL = _resolve_default_ttl()


def normalize_overview_query(query: str) -> str:
    return " ".join(query.strip().lower().split())


def generate_overview_cache_key(
    query: str,
    vector_index_version: int,
    model_version: str,
    prompt_version: str,
) -> str:
    normalized_query = normalize_overview_query(query)
    query_hash = hashlib.sha256(normalized_query.encode("utf-8")).hexdigest()
    return (
        f"sift:overview:v{vector_index_version}:{query_hash}"
        f":model={model_version}:prompt={prompt_version}"
    )


async def get_cached_overview(
    redis_manager,
    cache_key: str,
) -> AIOverviewResponse | None:
    if redis_manager is None or redis_manager.redis_client is None:
        return None
    try:
        cached_overview = await redis_manager.redis_client.get(cache_key)
        if cached_overview is not None:
            return AIOverviewResponse.model_validate_json(cached_overview)
        return None
    except Exception as e:  # noqa: BLE001
        print(
            f"[bold red][RETRIEVE OVERVIEW CACHE FAILED][/bold red] "
            f"Could not retrieve cache from Redis. {type(e).__name__}: {e}"
        )
        return None


async def set_cached_overview(
    redis_manager,
    cache_key: str,
    overview: AIOverviewResponse,
    expiration: int = DEFAULT_OVERVIEW_CACHE_TTL,
) -> None:
    if overview.status != "GENERATED_SUCCESSFULLY":
        return
    if expiration <= 0:
        return
    if redis_manager is None or redis_manager.redis_client is None:
        return
    try:
        await redis_manager.redis_client.setex(
            cache_key,
            expiration,
            overview.model_dump_json(),
        )
        print(
            f"[bold green][OVERVIEW CACHE SET][/bold green] "
            f"Cache set for key: {cache_key} with expiration: {expiration} seconds."
        )
    except Exception as e:  # noqa: BLE001
        print(
            f"[bold red][SET OVERVIEW CACHE FAILED][/bold red] "
            f"Could not set cache: {type(e).__name__}: {e}"
        )
        return
