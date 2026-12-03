import logging

from rich import print as rich_print

from schemas.search_index import IndexStats
from src.ai_overview.citations import get_citations
from src.ai_overview.context import ContextBuilder
from src.ai_overview.evaluator import evaluate_evidence
from src.ai_overview.llm import MODEL_VERSION, generate
from src.ai_overview.prompt import (
    INSUFFICIENT_EVIDENCE_MARKER,
    PROMPT_VERSION,
    build_messages,
)
from src.ai_overview.retriever import retrieve_chunks
from src.api.schemas import AIOverviewResponse
from src.cache.overview_cache import (
    DEFAULT_OVERVIEW_CACHE_TTL,
    generate_overview_cache_key,
    get_cached_overview,
    normalize_overview_query,
    set_cached_overview,
)
from src.cache.redis_manager import RedisManager
from storage.vectordb import VectorDB

logger = logging.getLogger(__name__)


def _is_insufficient_evidence_response(overview: str) -> bool:
    cleaned = overview.strip().strip("`\"'.").strip()
    marker = INSUFFICIENT_EVIDENCE_MARKER.strip(".")
    return cleaned == marker or overview.strip().startswith(marker)


class AIOverviewService:
    def __init__(
        self,
        vector_db: VectorDB,
        redis_manager: RedisManager | None = None,
        model_version: str = MODEL_VERSION,
        prompt_version: str = PROMPT_VERSION,
        cache_ttl: int = DEFAULT_OVERVIEW_CACHE_TTL,
    ):
        self.vector_db = vector_db
        self.redis_manager = redis_manager
        self.model_version = model_version
        self.prompt_version = prompt_version
        self.cache_ttl = cache_ttl
        self.context_builder = ContextBuilder()

    async def get_vector_index_version(self) -> int:
        stats = await IndexStats.find_one({"id_name": "global_stats"})
        return stats.vector_index_version if stats is not None else 1

    async def retrieve(self, query: str) -> list[dict]:
        return await retrieve_chunks(
            query=query,
            vector_db=self.vector_db,
        )

    def build_context(self, retrieved_chunks: list[dict]) -> dict:
        return self.context_builder.build(retrieved_chunks)

    def get_sources(self, context: dict) -> list[dict]:
        return get_citations(context)

    def build_prompt(self, query: str, context: dict) -> list[dict]:
        return build_messages(query=query, context=context["context"])

    async def generate_from_messages(self, messages: list[dict]) -> str | None:
        return await generate(messages)

    async def generate_overview(self, query: str) -> AIOverviewResponse:
        clean_query = query.strip()
        if not clean_query:
            return AIOverviewResponse(
                status="NOT_GENERATED_DUE_TO_EMPTY_QUERY",
                reason="Query cannot be empty",
                overview=None,
                sources=[],
            )

        normalized_query = normalize_overview_query(clean_query)
        vector_index_version = await self.get_vector_index_version()
        cache_key = generate_overview_cache_key(
            query=normalized_query,
            vector_index_version=vector_index_version,
            model_version=self.model_version,
            prompt_version=self.prompt_version,
        )

        cached_response = await get_cached_overview(self.redis_manager, cache_key)
        if cached_response is not None:
            rich_print("[bold green][OVERVIEW CACHE HIT][/bold green]")
            return cached_response
        rich_print("[bold yellow][OVERVIEW CACHE MISS][/bold yellow]")

        try:
            chunks = await self.retrieve(clean_query)
        except Exception:
            logger.exception("AI Overview chunk retrieval failed")

            return AIOverviewResponse(
                status="NOT_GENERATED_DUE_TO_RETRIEVAL_ERROR",
                reason="Chunk retrieval failed",
                overview=None,
                sources=[],
            )

        context = self.build_context(chunks)
        sources = self.get_sources(context)

        evaluation = evaluate_evidence(
            query=clean_query,
            context=context,
            chunks=chunks,
        )
        
        if not evaluation["sufficient"]:
            return AIOverviewResponse(
                status="NOT_GENERATED_DUE_TO_INSUFFICIENT_EVIDENCE",
                reason=evaluation["reason"],
                overview=None, 
                sources=[],
            )

        messages = self.build_prompt(clean_query, context)
        overview = await self.generate_from_messages(messages)

        if not overview:
            return AIOverviewResponse(
                status="NOT_GENERATED_DUE_TO_LLM_ERROR",
                reason=evaluation["reason"],
                overview=None,
                sources=[],
            )

        if _is_insufficient_evidence_response(overview):
            return AIOverviewResponse(
                status="NOT_GENERATED_DUE_TO_INSUFFICIENT_EVIDENCE",
                reason="LLM_INSUFFICIENT_EVIDENCE",
                overview=None,
                sources=[],
            )

        response = AIOverviewResponse(
            status="GENERATED_SUCCESSFULLY",
            overview=overview,
            sources=sources,
        )
        await set_cached_overview(
            self.redis_manager,
            cache_key,
            response,
            expiration=self.cache_ttl,
        )
        return response
