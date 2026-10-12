from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from app.mcp.tools import ToolResult


class AgentStepEvent(BaseModel):
    event_id: str
    tenant_id: str
    session_id: str
    incident_id: Optional[str] = None
    agent_name: str
    agent_role: str  # triage, investigator, responder, historian
    step_type: str   # thinking, tool_call, tool_result, handoff, final_answer, memory_update
    message: str
    tool_name: Optional[str] = None
    tool_args: Optional[Dict[str, Any]] = None
    tool_result: Optional[ToolResult] = None
    timestamp: str


class IncidentTrace(BaseModel):
    incident_id: str
    tenant_id: str
    session_id: str
    ordered_tool_calls: List[str] = Field(default_factory=list)
    cypher_queries: List[str] = Field(default_factory=list)
    nodes_visited: List[Dict[str, Any]] = Field(default_factory=list)
    edges_visited: List[Dict[str, Any]] = Field(default_factory=list)
    documents_cited: List[Dict[str, Any]] = Field(default_factory=list)
    blast_radius_summary: Optional[str] = None
    recommended_procedure: Optional[Dict[str, Any]] = None
    assigned_experts: List[Dict[str, Any]] = Field(default_factory=list)
    total_duration_ms: float = 0.0


class IncidentResponse(BaseModel):
    incident_id: str
    tenant_id: str
    session_id: str
    alert: str
    suspect_service: str
    root_cause_hypothesis: str
    recommended_action: str
    trace: IncidentTrace
    steps: List[AgentStepEvent] = Field(default_factory=list)
    is_session2_recall: bool = False
    recalled_from_incident_id: Optional[str] = None


class ResolutionResult(BaseModel):
    incident_id: str
    tenant_id: str
    status: str
    procedure_id: str
    procedure_success_rate: str
    episodes_created: int
    facts_created: int
    facts_superseded: int
    steps: List[AgentStepEvent] = Field(default_factory=list)
