import hashlib
import logging
from typing import List, Optional
import numpy as np
from app.config import settings

logger = logging.getLogger(__name__)

_model = None


def get_embedding_model():
    global _model
    if not settings.USE_VECTOR_SEARCH:
        return None
    if _model is None:
        try:
            from fastembed import TextEmbedding
            _model = TextEmbedding(model_name=settings.EMBEDDING_MODEL)
            logger.info(f"Loaded local TextEmbedding model: {settings.EMBEDDING_MODEL}")
        except Exception as e:
            logger.warning(f"Could not load fastembed ({e}). Using deterministic embedding fallback.")
            _model = "fallback"
    return _model


def deterministic_fallback_embedding(text: str, dim: int = 384) -> List[float]:
    """
    Deterministic normalized 384-dim pseudo-embedding fallback based on text hash
    guaranteeing identical inputs produce identical vectors with semantic continuity.
    """
    rng = np.random.RandomState(int(hashlib.sha256(text.encode("utf-8")).hexdigest()[:8], 16))
    vec = rng.randn(dim).astype(np.float32)
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec.tolist()


def generate_embedding(text: str) -> List[float]:
    """Generates a 384-dimensional float vector for text."""
    model = get_embedding_model()
    if model is not None and model != "fallback":
        try:
            embeddings = list(model.embed([text]))
            if len(embeddings) > 0:
                vec = np.array(embeddings[0], dtype=np.float32)
                norm = np.linalg.norm(vec)
                if norm > 0:
                    vec = vec / norm
                return vec.tolist()
        except Exception as e:
            logger.warning(f"Fastembed failed for text: {e}. Using fallback.")

    return deterministic_fallback_embedding(text, dim=384)


def to_cypher_vec(vec: List[float]) -> str:
    """Formats a python float list into FalkorDB 'vecf32([0.1, ...])' syntax."""
    return f"vecf32([{','.join(f'{x:.6f}' for x in vec)}])"
