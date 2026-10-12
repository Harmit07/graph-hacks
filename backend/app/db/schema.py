import logging
from typing import List
from app.db.connection import get_graph
from app.config import settings

logger = logging.getLogger(__name__)

INDEX_QUERIES: List[str] = [
    "CREATE INDEX FOR (s:Service) ON (s.name)",
    "CREATE INDEX FOR (p:Person) ON (p.name)",
    "CREATE INDEX FOR (t:Team) ON (t.name)",
    "CREATE INDEX FOR (i:Incident) ON (i.id)",
    "CREATE INDEX FOR (e:Episode) ON (e.id)",
    "CREATE INDEX FOR (e:Episode) ON (e.session_id)",
    "CREATE INDEX FOR (f:Fact) ON (f.id)",
    "CREATE INDEX FOR (pr:Procedure) ON (pr.id)",
    "CREATE INDEX FOR (pr:Procedure) ON (pr.incident_type)",
    "CREATE INDEX FOR (tk:Task) ON (tk.id)",
    "CREATE INDEX FOR (d:Decision) ON (d.id)",
    "CREATE INDEX FOR (doc:Document) ON (doc.id)",
]

VECTOR_INDEX_QUERIES: List[str] = [
    "CREATE VECTOR INDEX FOR (i:Incident) ON (i.embedding) OPTIONS {dimension: 384, similarityFunction: 'cosine'}",
    "CREATE VECTOR INDEX FOR (f:Fact) ON (f.embedding) OPTIONS {dimension: 384, similarityFunction: 'cosine'}",
]


def init_schema(tenant_id: str):
    """
    Ensures all indexes and vector indexes exist on the specified tenant graph.
    Gracefully ignores already-existing index errors.
    """
    g = get_graph(tenant_id)
    graph_name = settings.graph_name_for_tenant(tenant_id)

    for q in INDEX_QUERIES:
        try:
            g.query(q)
            logger.debug(f"Applied index on {graph_name}: {q}")
        except Exception as e:
            # Index might already exist, which is expected
            logger.debug(f"Index notice on {graph_name}: {e}")

    if settings.USE_VECTOR_SEARCH:
        for vq in VECTOR_INDEX_QUERIES:
            try:
                g.query(vq)
                logger.debug(f"Applied vector index on {graph_name}: {vq}")
            except Exception as e:
                logger.debug(f"Vector index notice on {graph_name}: {e}")

    logger.info(f"Schema initialized for graph '{graph_name}'")
