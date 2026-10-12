import pytest
from app.mcp import tools


def test_blast_radius_calculation():
    """
    Tests blast radius traversal:
    When checkout-service or payment-router has an issue, what upstream services break?
    """
    tenant_id = "acme"

    # Blast radius of payment-router
    res = tools.blast_radius(tenant_id, "payment-router", depth=3)
    data = res.data
    assert data["target_service"] == "payment-router"
    impacted = [d["service"] for d in data["impacted_services"]]

    # checkout-service, web-storefront, mobile-bff, api-gateway all depend on payment-router
    assert "checkout-service" in impacted
    assert "web-storefront" in impacted
    assert data["tier1_impact_count"] >= 3


def test_shortest_dependency_path():
    """Tests finding the shortest path between storefront and stripe-connector."""
    tenant_id = "acme"
    res = tools.shortest_dependency_path(tenant_id, "web-storefront", "stripe-connector")
    data = res.data
    path = data["path"]

    assert len(path) >= 3
    assert path[0] == "web-storefront"
    assert path[-1] == "stripe-connector"
    assert "checkout-service" in path
    assert "payment-router" in path
