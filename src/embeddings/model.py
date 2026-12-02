# here it loads the model and convert text into numerical vector embeddings

import time

import numpy as np
from rich import print
from sentence_transformers import SentenceTransformer

MODEL_NAME = "intfloat/multilingual-e5-small"

_model: SentenceTransformer | None = None


def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model

def load_embedding_model() -> SentenceTransformer:
    print(f"[bold blue][EMBEDDING MODEL][/bold blue] Loading {MODEL_NAME}...")
    
    start = time.perf_counter()
    model = get_model()
    elapsed = time.perf_counter() - start
    
    print(f"[bold blue][EMBEDDING MODEL][/bold blue] Loaded successfully in {elapsed:.2f} seconds.")
    
    return model

def validate_text(text: str) -> str:
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Input must be a non-empty string.")
    return text.strip()

def count_tokens(text: str) -> int:
    return len(get_model().tokenizer.encode(text, add_special_tokens=False))

def embed_query(text: str) -> np.ndarray:
    validated_text = validate_text(text)
    text = f"query: {validated_text}"
    return get_model().encode(text, normalize_embeddings=True)

def embed_passages(texts: list[str]) -> np.ndarray:
    validated_texts = [
        validate_text(text) for text in texts
    ]
    texts = [
        f"passage: {text}" for text in validated_texts
    ]
    return get_model().encode(texts, normalize_embeddings=True)
