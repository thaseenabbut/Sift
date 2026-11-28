from typing import Any

from beanie import Document, Indexed
from pydantic import BaseModel, Field, PrivateAttr, field_validator


class Posting(BaseModel):
    url: str
    tf: int = 0
    positions: list[int] = Field(default_factory=list)

class TermDocument(Document):
    term: Indexed(str, unique=True)
    document_frequency: int = 0
    postings: list[Posting] = Field(default_factory=list)
    _postings_by_url: dict[str, Posting] | None = PrivateAttr(default=None)

    @field_validator("postings", mode="before")
    @classmethod
    def coerce_postings(cls, value: Any) -> Any:
        # Older indexes stored postings as {url: {tf, positions}} instead of a list.
        if isinstance(value, dict):
            return [
                {"url": url, **posting} if isinstance(posting, dict) else posting
                for url, posting in value.items()
            ]
        return value

    @property
    def postings_by_url(self) -> dict[str, Posting]:
        if self._postings_by_url is None:
            self._postings_by_url = {p.url: p for p in self.postings}
        return self._postings_by_url

    class Settings:
        name = "term_documents"
        indexes = ["postings.url"]  # noqa: RUF012

class IndexStats(Document):
    id_name: Indexed(str, unique=True) = "global_stats"
    document_length: dict[str, int] = Field(default_factory=dict)
    avg_document_length: float = 0.0
    total_documents: int = 0
    index_version: int = 1
    vector_index_version: int = 1

    class Settings:
        name = "index_stats"
