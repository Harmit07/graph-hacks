import pytest
from app.db.connection import get_graph
from app.api.routes import verify_tenant_isolation


def test_tenant_isolation_database_keys():
    """Validates that ACME and GLOBEX operate on strictly isolated graphs."""
    g_acme = get_graph("acme")
    g_globex = get_graph("globex")

    # Acme has payment-router, Globex must not
    acme_res = g_acme.query("MATCH (s:Service {name: 'payment-router'}) RETURN count(s) AS cnt")
    assert acme_res.result_set[0][0] > 0, "Acme should have payment-router"

    globex_leak = g_globex.query("MATCH (s:Service {name: 'payment-router'}) RETURN count(s) AS cnt")
    assert globex_leak.result_set[0][0] == 0, "Globex MUST NOT contain payment-router"

    # Globex has flink-processor, Acme must not
    globex_res = g_globex.query("MATCH (s:Service {name: 'flink-processor'}) RETURN count(s) AS cnt")
    assert globex_res.result_set[0][0] > 0, "Globex should have flink-processor"

    acme_leak = g_acme.query("MATCH (s:Service {name: 'flink-processor'}) RETURN count(s) AS cnt")
    assert acme_leak.result_set[0][0] == 0, "Acme MUST NOT contain flink-processor"


def test_tenant_isolation_api_verifier():
    """Tests the programmatic isolation verification endpoint response."""
    report = verify_tenant_isolation()
    assert report["isolation_verified"] is True
    assert len(report["proofs"]) == 5
    for proof in report["proofs"]:
        assert proof["passed"] is True, f"Failed isolation proof: {proof['test']}"
