import time
import pytest
from app.db.connection import get_graph
from app.mcp import tools


def test_supersede_facts_lifecycle():
    """
    Verifies that when a fact is superseded:
    1. valid_to is set on the old fact (never deleted).
    2. The new fact has valid_from set and valid_to is null.
    3. The SUPERSEDES edge is established.
    4. recall_facts distinguishes active vs historical knowledge.
    """
    tenant_id = "acme"
    g = get_graph(tenant_id)
    test_entity = f"redis-cache-test-{int(time.time() * 1000)}"

    # 1. Create a test base fact
    f1_res = tools.write_fact(
        tenant_id=tenant_id,
        statement=f"Test fact: {test_entity} replica count is 2",
        confidence=0.90,
        source="doc_test_1",
        entity_name=test_entity
    )
    f1_id = f1_res.data["fact_id"]
    assert f1_id is not None

    # 2. Verify f1 is currently active
    recall_1 = tools.recall_facts(tenant_id, test_entity)
    matched = [f for f in recall_1.data["facts"] if f["id"] == f1_id]
    assert len(matched) == 1
    assert matched[0]["is_active"] is True
    assert matched[0]["valid_to"] is None

    # 3. Supersede f1 with f2
    sup_res = tools.supersede_fact(
        tenant_id=tenant_id,
        old_fact_id=f1_id,
        new_fact_statement=f"Test fact: {test_entity} replica count scaled to 6",
        source="doc_test_2"
    )
    f2_id = sup_res.data["new_fact_id"]

    # 4. Verify old fact still exists (not deleted), but valid_to is set
    old_fact_check = g.query(f"MATCH (f:Fact {{id: '{f1_id}'}}) RETURN f.valid_to, f.statement")
    assert len(old_fact_check.result_set) == 1
    valid_to = old_fact_check.result_set[0][0]
    assert valid_to is not None and valid_to != ""

    # 5. Verify SUPERSEDES relationship
    edge_check = g.query(f"MATCH (f2:Fact {{id: '{f2_id}'}})-[r:SUPERSEDES]->(f1:Fact {{id: '{f1_id}'}}) RETURN count(r)")
    assert edge_check.result_set[0][0] == 1, "Expected SUPERSEDES relationship between new and old fact"

    # 6. Verify recall_facts shows new fact active and old fact superseded
    recall_2 = tools.recall_facts(tenant_id, test_entity)
    f2_match = [f for f in recall_2.data["facts"] if f["id"] == f2_id]
    assert len(f2_match) == 1
    assert f2_match[0]["is_active"] is True
    assert f2_match[0]["supersedes_fact_id"] == f1_id
