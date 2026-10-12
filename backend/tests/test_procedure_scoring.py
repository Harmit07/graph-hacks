import pytest
from app.mcp import tools
from app.db.connection import get_graph


def test_procedure_scoring_and_step_ordering():
    """
    Tests:
    1. Retrieval of procedure scored by success rate.
    2. Ordered Step traversal via FIRST_STEP and NEXT.
    3. Outcome update incrementing success count.
    """
    tenant_id = "acme"

    # 1. Retrieve best procedure for payment_latency
    res = tools.get_best_procedure(tenant_id, "payment_latency")
    proc = res.data
    assert proc is not None
    assert proc["id"] == "PROC-PAY-01"
    assert proc["success_count"] >= 18
    assert len(proc["steps"]) >= 4

    # Check step ordering: 1, 2, 3, 4
    orders = [s["order"] for s in proc["steps"]]
    assert orders == sorted(orders)
    assert orders[0] == 1

    # 2. Update outcome
    old_successes = proc["success_count"]
    update_res = tools.update_procedure_outcome(tenant_id, proc["id"], succeeded=True)
    assert update_res.data["success_count"] == old_successes + 1

    # 3. Verify graph has updated count
    g = get_graph(tenant_id)
    check = g.query(f"MATCH (p:Procedure {{id: '{proc['id']}'}}) RETURN p.success_count")
    assert check.result_set[0][0] == old_successes + 1
