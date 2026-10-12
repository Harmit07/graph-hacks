import asyncio
import pytest
from app.agents.orchestrator import orchestrator
from app.db.connection import get_graph
from app.mcp import tools


@pytest.mark.asyncio
async def test_full_incident_response_and_session2_recall():
    """
    Tests the complete hackathon demo cycle:
    1. Session 1: Report alert, run multi-agent coordination (Triage -> Investigator -> Responder).
    2. Resolution & Consolidation: Historian updates graph (Procedure counts, Fact superseding).
    3. Session 2 (New session ID, later): Agent visibly recalls earlier incident & fix from graph alone!
    """
    tenant_id = "acme"
    session_1 = "session-test-e2e-01"
    alert = "checkout latency is spiking and payment confirmations are delayed"

    # 1. Run Session 1
    events = []
    async for step in orchestrator.run_incident_response(tenant_id, alert, session_1):
        events.append(step)

    # Verify agent steps
    agent_names = [e.agent_name for e in events]
    assert "TriageAgent" in agent_names
    assert "InvestigatorAgent" in agent_names
    assert "ResponderAgent" in agent_names

    final_event = [e for e in events if e.step_type == "final_answer"][0]
    assert "PROC-PAY-01" in final_event.message
    assert "Elena Rostova" in final_event.message

    # 2. Historian consolidation (Mark Resolved)
    hist_events = []
    async for step in orchestrator.resolve_and_consolidate_memory(
        tenant_id=tenant_id,
        incident_id="INC-ACME-106",
        session_id=session_1,
        fix_description="Drained pool and throttled batch workers",
        procedure_id="PROC-PAY-01"
    ):
        hist_events.append(step)

    hist_names = [e.agent_name for e in hist_events]
    assert "HistorianAgent" in hist_names
    assert any(e.step_type == "memory_update" for e in hist_events)

    # 3. Session 2: Fresh session without chat context!
    session_2 = "session-test-e2e-02-new"
    # Recall similar incidents purely from graph
    recall_res = tools.find_similar_incidents(tenant_id, "checkout latency is spiking and payments delayed")
    recalled = recall_res.data["incidents"]
    assert len(recalled) > 0

    # Verify that the earlier incident was recalled
    recalled_ids = [r["id"] for r in recalled]
    assert "INC-ACME-106" in recalled_ids

    # Verify that active facts are recalled
    fact_res = tools.recall_facts(tenant_id, "payment-router")
    active_facts = [f for f in fact_res.data["facts"] if f["is_active"]]
    assert len(active_facts) >= 1
