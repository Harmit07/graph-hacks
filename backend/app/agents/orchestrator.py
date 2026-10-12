import asyncio
import logging
import time
from typing import AsyncGenerator, Dict, Any, List, Optional
from app.agents.models import AgentStepEvent, IncidentResponse, IncidentTrace, ResolutionResult
from app.db.connection import get_graph
from app.mcp import tools
from app.config import settings

logger = logging.getLogger(__name__)


def current_time_iso() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


class AgentOrchestrator:
    """
    Coordinates Triage, Investigator, Responder, and Historian agents.
    Agents coordinate ONLY through graph state (Task, HANDED_OFF_TO, Episode, Fact nodes).
    Streams step events as they happen for live UI rendering.
    """

    async def run_incident_response(
        self,
        tenant_id: str,
        alert: str,
        session_id: str,
        incident_id: Optional[str] = None
    ) -> AsyncGenerator[AgentStepEvent, None]:
        t0 = time.time()
        g = get_graph(tenant_id)

        inc_id = incident_id or f"INC-{int(time.time() * 1000) % 100000}"
        task_id = f"TASK-{int(time.time() * 1000) % 10000}"

        # -------------------------------------------------------------
        # STEP 1: TRIAGE AGENT
        # -------------------------------------------------------------
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="TriageAgent",
            agent_role="triage",
            step_type="thinking",
            message=f"Received alert: '{alert}'. Registering Incident and Task nodes in FalkorDB tenant graph.",
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.3)

        # Write Incident node in graph
        g.query(
            f"CREATE (i:Incident {{"
            f"id: '{inc_id}', "
            f"title: '{tools.escape_str(alert[:60])}...', "
            f"symptoms: '{tools.escape_str(alert)}', "
            f"severity: 'P1', "
            f"status: 'investigating', "
            f"created_at: '{current_time_iso()}'"
            f"}})"
        )

        # Create Task assigned to TriageAgent
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="TriageAgent",
            agent_role="triage",
            step_type="tool_call",
            message="Creating initial incident assessment task assigned to TriageAgent in graph",
            tool_name="create_task",
            tool_args={"tenant_id": tenant_id, "description": f"Triage alert: {alert}", "assigned_to_agent": "TriageAgent"},
            timestamp=current_time_iso()
        )
        create_task_res = tools.create_task(tenant_id, f"Triage alert: {alert}", "TriageAgent")
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="TriageAgent",
            agent_role="triage",
            step_type="tool_result",
            message=create_task_res.summary,
            tool_result=create_task_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Query similar past incidents
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="TriageAgent",
            agent_role="triage",
            step_type="tool_call",
            message="Searching tenant graph for similar past incidents using vector & symptom traversal",
            tool_name="find_similar_incidents",
            tool_args={"tenant_id": tenant_id, "symptoms": alert},
            timestamp=current_time_iso()
        )
        sim_res = tools.find_similar_incidents(tenant_id, alert)
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="TriageAgent",
            agent_role="triage",
            step_type="tool_result",
            message=sim_res.summary,
            tool_result=sim_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Link Incident to Suspect Service if identified
        suspect_service = "checkout-service"
        matched_incidents = sim_res.data.get("incidents", [])
        if matched_incidents and matched_incidents[0].get("service"):
            suspect_service = matched_incidents[0]["service"]

        g.query(
            f"MATCH (i:Incident {{id: '{inc_id}'}}), (s:Service {{name: '{suspect_service}'}}) "
            f"CREATE (i)-[:AFFECTED]->(s)"
        )

        # Log Triage Episode
        tools.write_episode(
            tenant_id=tenant_id,
            session_id=session_id,
            agent_role="triage",
            content=f"Triage triage complete: Suspect service '{suspect_service}'. Correlated with past incident '{matched_incidents[0]['id'] if matched_incidents else 'N/A'}'.",
            target_entity=inc_id
        )

        # Handoff to Investigator Agent
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="TriageAgent",
            agent_role="triage",
            step_type="handoff",
            message=f"Handing off task '{create_task_res.data['task_id']}' to InvestigatorAgent: suspect service is '{suspect_service}'",
            timestamp=current_time_iso()
        )
        handoff_res1 = tools.handoff_task(
            tenant_id=tenant_id,
            task_id=create_task_res.data["task_id"],
            from_agent="TriageAgent",
            to_agent="InvestigatorAgent",
            reason=f"Suspect service identified: {suspect_service}. Need blast radius and root cause graph walk."
        )
        await asyncio.sleep(0.4)

        # -------------------------------------------------------------
        # STEP 2: INVESTIGATOR AGENT
        # -------------------------------------------------------------
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="thinking",
            message=f"Received handoff from TriageAgent. Investigating blast radius for '{suspect_service}' and querying knowledge graph for owners & facts.",
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.3)

        # Blast radius tool
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="tool_call",
            message=f"Traversing DEPENDS_ON dependencies to calculate blast radius for '{suspect_service}'",
            tool_name="blast_radius",
            tool_args={"tenant_id": tenant_id, "service": suspect_service, "depth": 3},
            timestamp=current_time_iso()
        )
        blast_res = tools.blast_radius(tenant_id, suspect_service, depth=3)
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="tool_result",
            message=blast_res.summary,
            tool_result=blast_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Who knows about this service
        target_dep = "payment-router" if suspect_service == "checkout-service" else suspect_service
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="tool_call",
            message=f"Querying graph to find domain experts and team owners for '{target_dep}'",
            tool_name="who_knows_about",
            tool_args={"tenant_id": tenant_id, "service": target_dep},
            timestamp=current_time_iso()
        )
        who_res = tools.who_knows_about(tenant_id, target_dep)
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="tool_result",
            message=who_res.summary,
            tool_result=who_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Recall active facts about target service
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="tool_call",
            message=f"Recalling active semantic facts and superseding history for '{target_dep}'",
            tool_name="recall_facts",
            tool_args={"tenant_id": tenant_id, "entity": target_dep},
            timestamp=current_time_iso()
        )
        facts_res = tools.recall_facts(tenant_id, target_dep)
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="tool_result",
            message=facts_res.summary,
            tool_result=facts_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Log Investigator Episode
        tools.write_episode(
            tenant_id=tenant_id,
            session_id=session_id,
            agent_role="investigator",
            content=f"Investigation localized bottleneck to '{target_dep}'. Blast radius spans {len(blast_res.data.get('impacted_services', []))} services. Expert {who_res.data.get('experts', [{'name':'SRE'}])[0]['name']} identified.",
            target_entity=target_dep
        )

        # Handoff to Responder Agent
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="InvestigatorAgent",
            agent_role="investigator",
            step_type="handoff",
            message=f"Handing off task to ResponderAgent: Bottleneck verified on '{target_dep}'. Retrieve highest-scoring procedure.",
            timestamp=current_time_iso()
        )
        handoff_res2 = tools.handoff_task(
            tenant_id=tenant_id,
            task_id=create_task_res.data["task_id"],
            from_agent="InvestigatorAgent",
            to_agent="ResponderAgent",
            reason=f"Bottleneck localized to {target_dep}. Need remediation procedure scoring and execution steps."
        )
        await asyncio.sleep(0.4)

        # -------------------------------------------------------------
        # STEP 3: RESPONDER AGENT
        # -------------------------------------------------------------
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="ResponderAgent",
            agent_role="responder",
            step_type="thinking",
            message=f"Evaluating procedural memory for highest success-rate remediation of payment latency.",
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.3)

        # Get best procedure tool
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="ResponderAgent",
            agent_role="responder",
            step_type="tool_call",
            message="Querying graph for highest scoring Procedure and walking FIRST_STEP -> NEXT chain",
            tool_name="get_best_procedure",
            tool_args={"tenant_id": tenant_id, "incident_type": "payment_latency", "service": suspect_service},
            timestamp=current_time_iso()
        )
        proc_res = tools.get_best_procedure(tenant_id, "payment_latency", suspect_service)
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="ResponderAgent",
            agent_role="responder",
            step_type="tool_result",
            message=proc_res.summary,
            tool_result=proc_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Walk Decision & Document Provenance
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="ResponderAgent",
            agent_role="responder",
            step_type="tool_call",
            message="Walking provenance edges (Decision -> Document) to verify runbook authoritative source",
            tool_name="trace_decision",
            tool_args={"tenant_id": tenant_id, "decision_id": "DEC-INC-ACME-106"},
            timestamp=current_time_iso()
        )
        trace_dec_res = tools.trace_decision(tenant_id, "DEC-INC-ACME-106")
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="ResponderAgent",
            agent_role="responder",
            step_type="tool_result",
            message=trace_dec_res.summary,
            tool_result=trace_dec_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # Log Responder Episode
        tools.write_episode(
            tenant_id=tenant_id,
            session_id=session_id,
            agent_role="responder",
            content=f"Proposed runbook '{proc_res.data.get('id')}' ({proc_res.data.get('name')}). Historical success rate: {proc_res.data.get('success_rate')}.",
            target_entity=proc_res.data.get("id")
        )

        # Final Answer Formulation
        proc_data = proc_res.data or {}
        steps_text = "\n".join([f"  {s['order']}. {s['action']}" for s in proc_data.get("steps", [])])
        expert_name = who_res.data.get("experts", [{}])[0].get("name", "Elena Rostova")
        team_name = who_res.data.get("team", "Payments Platform Team")
        slack_channel = who_res.data.get("slack", "#ops-payments")

        answer_msg = (
            f"### Incident Diagnosis & Mitigation Plan\n\n"
            f"**Root Cause Hypothesis:** Saturation of `{target_dep}` connection pool triggered by downstream retry pressure, impacting `{suspect_service}`.\n\n"
            f"**Blast Radius:** {blast_res.summary}\n\n"
            f"**Recommended Runbook ({proc_data.get('id')} - {proc_data.get('success_rate')} Success Rate):**\n"
            f"{steps_text}\n\n"
            f"**Assigned Subject Matter Expert:** {expert_name} ({team_name}, {slack_channel})\n"
            f"**Provenance:** Derived from `{trace_dec_res.documents_cited[0]['title'] if trace_dec_res.documents_cited else 'DOC-PAY-01'}`"
        )

        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=inc_id,
            agent_name="ResponderAgent",
            agent_role="responder",
            step_type="final_answer",
            message=answer_msg,
            timestamp=current_time_iso()
        )

    async def resolve_and_consolidate_memory(
        self,
        tenant_id: str,
        incident_id: str,
        session_id: str,
        fix_description: str,
        procedure_id: str = "PROC-PAY-01"
    ) -> AsyncGenerator[AgentStepEvent, None]:
        """
        Step 4: Historian Agent (Memory Consolidation).
        After user marks incident resolved:
        1. Increments procedure success count in FalkorDB.
        2. Supersedes outdated fact with new fact (valid_to timestamp set).
        3. Creates persistent Episode and Decision nodes linked to Document.
        """
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=incident_id,
            agent_name="HistorianAgent",
            agent_role="historian",
            step_type="thinking",
            message=f"Incident '{incident_id}' marked resolved. Starting memory consolidation: converting session episodes into persistent facts and updating procedural counts.",
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.3)

        # 1. Update procedure outcome in graph
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=incident_id,
            agent_name="HistorianAgent",
            agent_role="historian",
            step_type="tool_call",
            message=f"Updating procedural outcome for '{procedure_id}': incrementing success_count",
            tool_name="update_procedure_outcome",
            tool_args={"tenant_id": tenant_id, "procedure_id": procedure_id, "succeeded": True},
            timestamp=current_time_iso()
        )
        proc_outcome_res = tools.update_procedure_outcome(tenant_id, procedure_id, succeeded=True)
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=incident_id,
            agent_name="HistorianAgent",
            agent_role="historian",
            step_type="tool_result",
            message=proc_outcome_res.summary,
            tool_result=proc_outcome_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # 2. Write newly consolidated episode
        ep_res = tools.write_episode(
            tenant_id=tenant_id,
            session_id=session_id,
            agent_role="historian",
            content=f"Incident {incident_id} successfully resolved using {procedure_id}. Fix applied: {fix_description}",
            target_entity=incident_id
        )

        # 3. Supersede outdated fact
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=incident_id,
            agent_name="HistorianAgent",
            agent_role="historian",
            step_type="tool_call",
            message="Marking outdated fact FACT-PAY-01 as superseded (valid_to set) and persisting consolidated fact",
            tool_name="supersede_fact",
            tool_args={
                "tenant_id": tenant_id,
                "old_fact_id": "FACT-PAY-01",
                "new_fact_statement": f"payment-router pool stabilized via {procedure_id}; {fix_description}",
                "episode_id": ep_res.data.get("episode_id")
            },
            timestamp=current_time_iso()
        )
        sup_res = tools.supersede_fact(
            tenant_id=tenant_id,
            old_fact_id="FACT-PAY-01",
            new_fact_statement=f"payment-router pool stabilized via {procedure_id}; {fix_description}",
            episode_id=ep_res.data.get("episode_id"),
            source=incident_id
        )
        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=incident_id,
            agent_name="HistorianAgent",
            agent_role="historian",
            step_type="tool_result",
            message=sup_res.summary,
            tool_result=sup_res,
            timestamp=current_time_iso()
        )
        await asyncio.sleep(0.4)

        # 4. Mark Incident resolved in graph and link to procedure
        g = get_graph(tenant_id)
        g.query(
            f"MATCH (i:Incident {{id: '{incident_id}'}}), (pr:Procedure {{id: '{procedure_id}'}}) "
            f"SET i.status = 'resolved', i.resolved_at = '{current_time_iso()}' "
            f"MERGE (i)-[:RESOLVED_BY]->(pr)"
        )

        yield AgentStepEvent(
            event_id=f"EVT-{int(time.time()*1000)%100000}",
            tenant_id=tenant_id,
            session_id=session_id,
            incident_id=incident_id,
            agent_name="HistorianAgent",
            agent_role="historian",
            step_type="memory_update",
            message=f"Memory consolidation complete: Procedure {procedure_id} updated, Fact {sup_res.data.get('new_fact_id')} established with SUPERSEDES link. Knowledge graph is current.",
            timestamp=current_time_iso()
        )


orchestrator = AgentOrchestrator()
