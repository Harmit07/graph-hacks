import logging
from typing import Dict, Any, List, Optional
from app.mcp import tools

logger = logging.getLogger(__name__)

# Try to initialize official MCP Server if SDK is present
mcp_server = None
try:
    # In mcp v2+, MCPServer is the class
    try:
        from mcp.server.mcpserver import MCPServer
        mcp_server = MCPServer(name="mnemo-graph-mcp")
    except ImportError:
        from mcp.server.fastmcp import FastMCP
        mcp_server = FastMCP(name="mnemo-graph-mcp")
except Exception as e:
    logger.info(f"MCP Server standalone protocol runner available via tool manifest: {e}")


# Model Context Protocol (MCP) Tool Schemas definition
MCP_TOOL_DEFINITIONS = [
    {
        "name": "find_similar_incidents",
        "description": "Recalls past similar incidents in the tenant graph using vector similarity or keyword matching.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier (e.g. 'acme', 'globex')"},
                "symptoms": {"type": "string", "description": "Alert symptoms, error message or issue description"},
                "service": {"type": "string", "description": "Optional suspect service name"}
            },
            "required": ["tenant_id", "symptoms"]
        }
    },
    {
        "name": "blast_radius",
        "description": "Calculates blast radius of a failing service: walks upstream DEPENDS_ON edges to answer what breaks if this service goes down.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "service": {"type": "string", "description": "Name of the target/failing service"},
                "depth": {"type": "integer", "description": "Traversal depth (default 3)", "default": 3}
            },
            "required": ["tenant_id", "service"]
        }
    },
    {
        "name": "shortest_dependency_path",
        "description": "Computes shortest dependency path between two services in the graph.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "from_service": {"type": "string", "description": "Starting service"},
                "to_service": {"type": "string", "description": "Destination service"}
            },
            "required": ["tenant_id", "from_service", "to_service"]
        }
    },
    {
        "name": "critical_services",
        "description": "Executes PageRank graph centrality to rank the most critical infrastructural bottleneck services.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"}
            },
            "required": ["tenant_id"]
        }
    },
    {
        "name": "service_communities",
        "description": "Runs community detection / label propagation to group tightly coupled microservices.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"}
            },
            "required": ["tenant_id"]
        }
    },
    {
        "name": "who_knows_about",
        "description": "Finds people ranked by historical WORKED_ON incident resolutions and team OWNS relationships for a service.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "service": {"type": "string", "description": "Service name"}
            },
            "required": ["tenant_id", "service"]
        }
    },
    {
        "name": "get_best_procedure",
        "description": "Retrieves the highest-scoring runbook Procedure (success rate) for an incident type, returning ordered execution steps.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "incident_type": {"type": "string", "description": "Incident classification or symptom keyword"},
                "service": {"type": "string", "description": "Optional service name"}
            },
            "required": ["tenant_id", "incident_type"]
        }
    },
    {
        "name": "recall_session",
        "description": "Recalls all episodic memories and authored steps from a prior session ID.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "session_id": {"type": "string", "description": "The session ID to recall"}
            },
            "required": ["tenant_id", "session_id"]
        }
    },
    {
        "name": "recall_facts",
        "description": "Recalls active semantic Facts for an entity (valid_to is null) along with superseded history.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "entity": {"type": "string", "description": "Entity name or concept"}
            },
            "required": ["tenant_id", "entity"]
        }
    },
    {
        "name": "trace_decision",
        "description": "Walks DERIVED_FROM edge back to the source Document and MADE_IN to the Incident for full explainability.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string", "description": "Tenant identifier"},
                "decision_id": {"type": "string", "description": "The decision ID to trace provenance for"}
            },
            "required": ["tenant_id", "decision_id"]
        }
    },
    {
        "name": "write_episode",
        "description": "Writes an Episode node into episodic graph memory linked to author Agent and target entity.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string"},
                "session_id": {"type": "string"},
                "agent_role": {"type": "string"},
                "content": {"type": "string"},
                "target_entity": {"type": "string"}
            },
            "required": ["tenant_id", "session_id", "agent_role", "content"]
        }
    },
    {
        "name": "write_fact",
        "description": "Persists a new semantic Fact with confidence and provenance.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string"},
                "statement": {"type": "string"},
                "confidence": {"type": "number"},
                "source": {"type": "string"},
                "entity_name": {"type": "string"},
                "episode_id": {"type": "string"}
            },
            "required": ["tenant_id", "statement", "confidence", "source", "entity_name"]
        }
    },
    {
        "name": "supersede_fact",
        "description": "Sets valid_to on old fact, creates new fact, and establishes SUPERSEDES edge.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string"},
                "old_fact_id": {"type": "string"},
                "new_fact_statement": {"type": "string"},
                "episode_id": {"type": "string"},
                "source": {"type": "string"}
            },
            "required": ["tenant_id", "old_fact_id", "new_fact_statement"]
        }
    },
    {
        "name": "create_task",
        "description": "Creates a Task node in the graph assigned to an agent.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string"},
                "description": {"type": "string"},
                "assigned_to_agent": {"type": "string"},
                "priority": {"type": "string"}
            },
            "required": ["tenant_id", "description", "assigned_to_agent"]
        }
    },
    {
        "name": "handoff_task",
        "description": "Transfers task ownership in the graph via HANDED_OFF_TO edge.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string"},
                "task_id": {"type": "string"},
                "from_agent": {"type": "string"},
                "to_agent": {"type": "string"},
                "reason": {"type": "string"}
            },
            "required": ["tenant_id", "task_id", "from_agent", "to_agent", "reason"]
        }
    },
    {
        "name": "update_procedure_outcome",
        "description": "Increments procedure success_count or failure_count.",
        "input_schema": {
            "type": "object",
            "properties": {
                "tenant_id": {"type": "string"},
                "procedure_id": {"type": "string"},
                "succeeded": {"type": "boolean"}
            },
            "required": ["tenant_id", "procedure_id", "succeeded"]
        }
    }
]


def execute_tool(tool_name: str, arguments: Dict[str, Any]) -> tools.ToolResult:
    """Dispatches tool execution by name to the corresponding graph function."""
    fn_map = {
        "find_similar_incidents": tools.find_similar_incidents,
        "blast_radius": tools.blast_radius,
        "shortest_dependency_path": tools.shortest_dependency_path,
        "critical_services": tools.critical_services,
        "service_communities": tools.service_communities,
        "who_knows_about": tools.who_knows_about,
        "get_best_procedure": tools.get_best_procedure,
        "recall_session": tools.recall_session,
        "recall_facts": tools.recall_facts,
        "trace_decision": tools.trace_decision,
        "write_episode": tools.write_episode,
        "write_fact": tools.write_fact,
        "supersede_fact": tools.supersede_fact,
        "create_task": tools.create_task,
        "handoff_task": tools.handoff_task,
        "update_procedure_outcome": tools.update_procedure_outcome,
    }

    if tool_name not in fn_map:
        raise ValueError(f"Unknown tool: '{tool_name}'")

    fn = fn_map[tool_name]
    return fn(**arguments)
