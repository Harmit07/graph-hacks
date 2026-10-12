import logging
from typing import Optional, Dict, Any, List
from falkordb import FalkorDB
from app.config import settings

logger = logging.getLogger(__name__)

_client: Optional[FalkorDB] = None


def get_falkordb_client() -> FalkorDB:
    """Returns singleton FalkorDB client instance."""
    global _client
    if _client is None:
        kwargs: Dict[str, Any] = {
            "host": settings.FALKORDB_HOST,
            "port": settings.FALKORDB_PORT,
        }
        if settings.FALKORDB_PASSWORD:
            kwargs["password"] = settings.FALKORDB_PASSWORD
        _client = FalkorDB(**kwargs)
        logger.info(f"Connected to FalkorDB at {settings.FALKORDB_HOST}:{settings.FALKORDB_PORT}")
    return _client


def get_graph(tenant_id: str):
    """
    Returns the isolated FalkorDB graph for the given tenant.
    Always uses FalkorDB multi-graph convention: 'tenant_<id>'
    """
    client = get_falkordb_client()
    graph_name = settings.graph_name_for_tenant(tenant_id)
    return client.select_graph(graph_name)


def list_tenant_graphs() -> List[str]:
    """Returns all graph names in FalkorDB starting with 'tenant_'."""
    client = get_falkordb_client()
    try:
        graphs = client.list_graphs()
        return [g for g in graphs if g.startswith("tenant_")]
    except Exception as e:
        logger.error(f"Failed to list graphs: {e}")
        return [settings.graph_name_for_tenant(t) for t in settings.tenant_list]


def drop_tenant_graph(tenant_id: str) -> bool:
    """Drops the graph for a specific tenant if it exists."""
    graph_name = settings.graph_name_for_tenant(tenant_id)
    client = get_falkordb_client()
    try:
        graphs = client.list_graphs()
        if graph_name in graphs:
            g = client.select_graph(graph_name)
            g.delete()
            logger.info(f"Dropped graph '{graph_name}'")
        return True
    except Exception as e:
        logger.warning(f"Notice dropping graph '{graph_name}': {e}")
        return False
