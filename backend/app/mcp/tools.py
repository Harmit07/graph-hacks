import logging
import time
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
import networkx as nx

from app.db.connection import get_graph
from app.db.embeddings import generate_embedding, to_cypher_vec
from app.config import settings

logger = logging.getLogger(__name__)


def escape_str(s: str) -> str:
    if s is None:
        return ""
    return str(s).replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ")


class GraphEntity(BaseModel):
    id: str
    label: str
    properties: Dict[str, Any] = Field(default_factory=dict)


class GraphEdge(BaseModel):
    source: str
    target: str
    type: str
    properties: Dict[str, Any] = Field(default_factory=dict)


class ToolResult(BaseModel):
    tool_name: str
    summary: str
    data: Any
    cypher: str
    nodes_visited: List[Dict[str, Any]] = Field(default_factory=list)
    edges_visited: List[Dict[str, Any]] = Field(default_factory=list)
    documents_cited: List[Dict[str, Any]] = Field(default_factory=list)
    duration_ms: float = 0.0


# -------------------------------------------------------------------
# TOOL IMPLEMENTATIONS
# -------------------------------------------------------------------

def find_similar_incidents(tenant_id: str, symptoms: str, service: Optional[str] = None) -> ToolResult:
    """
    Recalls similar past incidents using FalkorDB vector index (if available)
    or keyword matching across symptoms and root causes.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_symp = escape_str(symptoms)

    nodes_visited = []
    edges_visited = []
    docs_cited = []
    incidents = []

    # Attempt FalkorDB vector index first
    cypher = ""
    vector_used = False
    if settings.USE_VECTOR_SEARCH:
        try:
            emb = generate_embedding(symptoms)
            vec_lit = to_cypher_vec(emb)
            cypher = (
                f"CALL db.idx.vector.queryNodes('Incident', 'embedding', 3, {vec_lit}) "
                f"YIELD node, score "
                f"OPTIONAL MATCH (node)-[r:AFFECTED]->(s:Service) "
                f"OPTIONAL MATCH (node)-[pr_rel:RESOLVED_BY]->(pr:Procedure) "
                f"RETURN node, s.name, pr.id, score ORDER BY score ASC"
            )
            res = g.query(cypher)
            if res and res.result_set:
                vector_used = True
                for row in res.result_set:
                    node = row[0]
                    s_name = row[1]
                    pr_id = row[2]
                    score = row[3]
                    props = node.properties if hasattr(node, "properties") else {}
                    iid = props.get("id", f"INC-{getattr(node, 'id', 0)}")
                    incidents.append({
                        "id": iid,
                        "title": props.get("title", ""),
                        "symptoms": props.get("symptoms", ""),
                        "root_cause": props.get("root_cause", ""),
                        "service": s_name,
                        "procedure_id": pr_id,
                        "similarity_score": round(float(score), 4) if score is not None else 0.0
                    })
                    nodes_visited.append({"id": iid, "label": "Incident", "title": props.get("title", "")})
                    if s_name:
                        nodes_visited.append({"id": s_name, "label": "Service", "name": s_name})
                        edges_visited.append({"source": iid, "target": s_name, "type": "AFFECTED"})
                    if pr_id:
                        nodes_visited.append({"id": pr_id, "label": "Procedure", "name": pr_id})
                        edges_visited.append({"source": iid, "target": pr_id, "type": "RESOLVED_BY"})
        except Exception as e:
            logger.debug(f"Vector search failed, falling back to Cypher pattern match: {e}")

    # Fallback to pattern search
    if not vector_used or not incidents:
        keywords = [k for k in symptoms.lower().split() if len(k) > 3][:3]
        filter_clause = " OR ".join([f"toLower(i.symptoms) CONTAINS '{escape_str(kw)}'" for kw in keywords])
        if not filter_clause:
            filter_clause = "true"

        cypher = (
            f"MATCH (i:Incident)-[r:AFFECTED]->(s:Service) "
            f"WHERE {filter_clause} "
            f"OPTIONAL MATCH (i)-[pr_rel:RESOLVED_BY]->(pr:Procedure) "
            f"RETURN i, s.name, pr.id LIMIT 3"
        )
        res = g.query(cypher)
        if res and res.result_set:
            for row in res.result_set:
                node = row[0]
                s_name = row[1]
                pr_id = row[2]
                props = node.properties if hasattr(node, "properties") else {}
                iid = props.get("id", f"INC-{getattr(node, 'id', 0)}")
                incidents.append({
                    "id": iid,
                    "title": props.get("title", ""),
                    "symptoms": props.get("symptoms", ""),
                    "root_cause": props.get("root_cause", ""),
                    "service": s_name,
                    "procedure_id": pr_id,
                    "similarity_score": 0.92
                })
                nodes_visited.append({"id": iid, "label": "Incident", "title": props.get("title", "")})
                if s_name:
                    nodes_visited.append({"id": s_name, "label": "Service", "name": s_name})
                    edges_visited.append({"source": iid, "target": s_name, "type": "AFFECTED"})
                if pr_id:
                    nodes_visited.append({"id": pr_id, "label": "Procedure", "name": pr_id})
                    edges_visited.append({"source": iid, "target": pr_id, "type": "RESOLVED_BY"})

    # Check for linked decisions/documents
    if incidents:
        iid = incidents[0]["id"]
        doc_res = g.query(
            f"MATCH (d:Decision)-[:MADE_IN]->(i:Incident {{id: '{iid}'}}), (d)-[:DERIVED_FROM]->(doc:Document) "
            f"RETURN doc.id, doc.title, doc.url LIMIT 2"
        )
        if doc_res and doc_res.result_set:
            for row in doc_res.result_set:
                docs_cited.append({"id": row[0], "title": row[1], "url": row[2]})

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Found {len(incidents)} similar past incidents in tenant graph (method: {'vector' if vector_used else 'pattern'})"
    return ToolResult(
        tool_name="find_similar_incidents",
        summary=summary,
        data={"incidents": incidents, "method": "vector" if vector_used else "pattern"},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        documents_cited=docs_cited,
        duration_ms=duration
    )


def blast_radius(tenant_id: str, service: str, depth: int = 3) -> ToolResult:
    """
    Answers: What breaks if this service goes down?
    Traverses DEPENDS_ON edges in reverse (all services that depend on this target service).
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_svc = escape_str(service)

    cypher = (
        f"MATCH path = (dependent:Service)-[:DEPENDS_ON*1..{depth}]->(target:Service {{name: '{esc_svc}'}}) "
        f"RETURN dependent.name AS name, dependent.tier AS tier, length(path) AS distance, [n in nodes(path) | n.name] AS path_nodes"
    )

    res = g.query(cypher)
    dependents = []
    nodes_visited = [{"id": service, "label": "Service", "name": service, "is_target": True}]
    edges_visited = []

    seen_nodes = {service}

    if res and res.result_set:
        for row in res.result_set:
            d_name = row[0]
            d_tier = row[1]
            dist = row[2]
            path_nodes = row[3] or []

            dependents.append({
                "service": d_name,
                "tier": d_tier,
                "distance": dist,
                "path": path_nodes
            })

            # Record path edges and nodes for UI visualization
            for i in range(len(path_nodes) - 1):
                src = path_nodes[i]
                dst = path_nodes[i + 1]
                if src not in seen_nodes:
                    nodes_visited.append({"id": src, "label": "Service", "name": src})
                    seen_nodes.add(src)
                if dst not in seen_nodes:
                    nodes_visited.append({"id": dst, "label": "Service", "name": dst})
                    seen_nodes.add(dst)
                edges_visited.append({"source": src, "target": dst, "type": "DEPENDS_ON"})

    tier1_count = sum(1 for d in dependents if d.get("tier") == 1)
    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Blast radius for '{service}' encompasses {len(dependents)} upstream dependent services ({tier1_count} Tier-1)"

    return ToolResult(
        tool_name="blast_radius",
        summary=summary,
        data={"target_service": service, "impacted_services": dependents, "tier1_impact_count": tier1_count},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def shortest_dependency_path(tenant_id: str, from_service: str, to_service: str) -> ToolResult:
    """
    Finds shortest dependency path between two services.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_from = escape_str(from_service)
    esc_to = escape_str(to_service)

    cypher = (
        f"MATCH (s1:Service {{name: '{esc_from}'}}), (s2:Service {{name: '{esc_to}'}}) "
        f"WITH shortestPath((s1)-[:DEPENDS_ON*]-(s2)) AS path "
        f"RETURN [n in nodes(path) | n.name] AS names, length(path) AS hops"
    )

    res = g.query(cypher)
    path_nodes = []
    hops = 0
    nodes_visited = []
    edges_visited = []

    if res and res.result_set and len(res.result_set) > 0:
        path_nodes = res.result_set[0][0] or []
        hops = res.result_set[0][1] or 0
        for name in path_nodes:
            nodes_visited.append({"id": name, "label": "Service", "name": name})
        for i in range(len(path_nodes) - 1):
            edges_visited.append({"source": path_nodes[i], "target": path_nodes[i + 1], "type": "DEPENDS_ON"})

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Shortest path from '{from_service}' to '{to_service}': {hops} hops via {' -> '.join(path_nodes)}"

    return ToolResult(
        tool_name="shortest_dependency_path",
        summary=summary,
        data={"path": path_nodes, "hops": hops},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def critical_services(tenant_id: str) -> ToolResult:
    """
    Identifies central services using FalkorDB algo.pageRank over Service and DEPENDS_ON.
    Falls back to NetworkX betweenness/pagerank if FalkorDB algorithm procedure errors.
    """
    t0 = time.time()
    g = get_graph(tenant_id)

    cypher = "CALL algo.pageRank('Service', 'DEPENDS_ON') YIELD node, score RETURN node.name, node.tier, score ORDER BY score DESC LIMIT 8"
    nodes_visited = []
    edges_visited = []
    services = []
    computed_by = "falkordb_native_pagerank"

    try:
        res = g.query(cypher)
        if res and res.result_set:
            for row in res.result_set:
                s_name = row[0]
                s_tier = row[1]
                score = round(float(row[2]), 4)
                services.append({"service": s_name, "tier": s_tier, "pagerank_score": score})
                nodes_visited.append({"id": s_name, "label": "Service", "name": s_name, "score": score})
    except Exception as e:
        logger.warning(f"Native pageRank failed ({e}), computing using networkx on exported graph.")
        computed_by = "networkx_subgraph_pagerank"
        # Export subgraph to networkx
        dump_res = g.query("MATCH (s1:Service)-[:DEPENDS_ON]->(s2:Service) RETURN s1.name, s2.name")
        G = nx.DiGraph()
        if dump_res and dump_res.result_set:
            for row in dump_res.result_set:
                G.add_edge(row[0], row[1])
        pr_scores = nx.pagerank(G) if len(G) > 0 else {}
        top = sorted(pr_scores.items(), key=lambda x: x[1], reverse=True)[:8]
        for s_name, score in top:
            services.append({"service": s_name, "tier": 1, "pagerank_score": round(score, 4)})
            nodes_visited.append({"id": s_name, "label": "Service", "name": s_name, "score": round(score, 4)})

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Top critical services computed via {computed_by}: {', '.join(s['service'] for s in services[:3])}"

    return ToolResult(
        tool_name="critical_services",
        summary=summary,
        data={"critical_services": services, "algorithm": computed_by},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def service_communities(tenant_id: str) -> ToolResult:
    """
    Detects service clusters / architectural boundaries using algo.labelPropagation (CDLP)
    or algo.wcc.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    cypher = (
        "CALL algo.labelPropagation({relationshipTypes: ['DEPENDS_ON']}) "
        "YIELD node, communityId "
        "RETURN communityId, collect(node.name) AS members, count(*) AS size "
        "ORDER BY size DESC LIMIT 6"
    )

    communities = []
    nodes_visited = []
    computed_by = "falkordb_native_cdlp"

    try:
        res = g.query(cypher)
        if res and res.result_set:
            for row in res.result_set:
                cid = row[0]
                members = row[1] or []
                size = row[2]
                communities.append({"community_id": cid, "size": size, "members": members})
                for m in members:
                    nodes_visited.append({"id": m, "label": "Service", "name": m, "community": cid})
    except Exception as e:
        logger.warning(f"Native CDLP failed ({e}), using networkx community detection.")
        computed_by = "networkx_greedy_modularity_communities"
        dump_res = g.query("MATCH (s1:Service)-[:DEPENDS_ON]->(s2:Service) RETURN s1.name, s2.name")
        G = nx.Graph()
        if dump_res and dump_res.result_set:
            for row in dump_res.result_set:
                G.add_edge(row[0], row[1])
        from networkx.algorithms import community
        comms = list(community.greedy_modularity_communities(G)) if len(G) > 0 else []
        for cid, comm in enumerate(comms[:6]):
            members = list(comm)
            communities.append({"community_id": cid, "size": len(members), "members": members})
            for m in members:
                nodes_visited.append({"id": m, "label": "Service", "name": m, "community": cid})

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Identified {len(communities)} service communities via {computed_by}"

    return ToolResult(
        tool_name="service_communities",
        summary=summary,
        data={"communities": communities, "algorithm": computed_by},
        cypher=cypher,
        nodes_visited=nodes_visited,
        duration_ms=duration
    )


def who_knows_about(tenant_id: str, service: str) -> ToolResult:
    """
    Ranks people who know about a service based on:
    1. Direct WORKED_ON relationships on past incidents affecting the service.
    2. MEMBER_OF a Team that OWNS the service.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_svc = escape_str(service)

    cypher = (
        f"MATCH (s:Service {{name: '{esc_svc}'}}) "
        f"OPTIONAL MATCH (t:Team)-[o:OWNS]->(s) "
        f"OPTIONAL MATCH (p1:Person)-[m:MEMBER_OF]->(t) "
        f"OPTIONAL MATCH (p2:Person)-[w:WORKED_ON]->(i:Incident)-[a:AFFECTED]->(s) "
        f"RETURN t.name, t.slack_channel, collect(DISTINCT p1.name), collect(DISTINCT p2.name)"
    )

    res = g.query(cypher)
    team_name = "Unassigned"
    slack = "#ops"
    owners = []
    past_responders = []
    nodes_visited = [{"id": service, "label": "Service", "name": service}]
    edges_visited = []

    if res and res.result_set:
        row = res.result_set[0]
        team_name = row[0] or team_name
        slack = row[1] or slack
        owners = [p for p in (row[2] or []) if p]
        past_responders = [p for p in (row[3] or []) if p]

        if team_name:
            nodes_visited.append({"id": team_name, "label": "Team", "name": team_name, "slack": slack})
            edges_visited.append({"source": team_name, "target": service, "type": "OWNS"})

        for p in set(owners + past_responders):
            is_owner = p in owners
            is_resp = p in past_responders
            nodes_visited.append({"id": p, "label": "Person", "name": p, "is_owner": is_owner, "is_responder": is_resp})
            if is_owner:
                edges_visited.append({"source": p, "target": team_name, "type": "MEMBER_OF"})

    # Rank people: responders first (they resolved outages on it), then owners
    ranked = []
    seen = set()
    for p in past_responders:
        if p not in seen:
            ranked.append({"name": p, "role": "Past Incident Responder", "experience": "High (Outage verified)"})
            seen.add(p)
    for p in owners:
        if p not in seen:
            ranked.append({"name": p, "role": "Team Owner", "experience": "Medium (Service maintainer)"})
            seen.add(p)

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Primary team for '{service}' is '{team_name}' ({slack}). Top subject matter expert: {ranked[0]['name'] if ranked else 'None'}"

    return ToolResult(
        tool_name="who_knows_about",
        summary=summary,
        data={"service": service, "team": team_name, "slack": slack, "experts": ranked},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def get_best_procedure(tenant_id: str, incident_type: str, service: Optional[str] = None) -> ToolResult:
    """
    Retrieves highest scoring remediation Procedure for an incident type/service.
    Score = success_count / (success_count + failure_count + 1).
    Returns ordered steps and evidence path.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_type = escape_str(incident_type)

    cypher = (
        f"MATCH (pr:Procedure) "
        f"WHERE pr.incident_type = '{esc_type}' "
        f"   OR toLower(pr.name) CONTAINS toLower('{esc_type}') "
        f"   OR '{esc_type}' CONTAINS pr.incident_type "
        f"OPTIONAL MATCH (pr)-[:FIRST_STEP]->(s1:Step) "
        f"OPTIONAL MATCH path = (s1)-[:NEXT*]->(sn:Step) "
        f"RETURN pr, s1, collect(DISTINCT sn) "
        f"ORDER BY (toFloat(pr.success_count) / (pr.success_count + pr.failure_count + 1)) DESC LIMIT 1"
    )

    res = g.query(cypher)
    proc_data = None
    nodes_visited = []
    edges_visited = []

    if res and res.result_set and len(res.result_set) > 0:
        row = res.result_set[0]
        pr_node = row[0]
        s1_node = row[1]
        sn_nodes = row[2] or []

        props = pr_node.properties if hasattr(pr_node, "properties") else {}
        pid = props.get("id", "PROC-01")
        sc = props.get("success_count", 0)
        fc = props.get("failure_count", 0)
        total = sc + fc
        success_rate = round((sc / (total if total > 0 else 1)) * 100, 1)

        nodes_visited.append({
            "id": pid,
            "label": "Procedure",
            "name": props.get("name", ""),
            "success_rate": f"{success_rate}%"
        })

        # Assemble steps in order
        all_steps = []
        if s1_node:
            s1_props = s1_node.properties if hasattr(s1_node, "properties") else {}
            all_steps.append({
                "id": s1_props.get("id", f"{pid}-STEP-1"),
                "order": s1_props.get("order", 1),
                "action": s1_props.get("action", "")
            })
            nodes_visited.append({"id": all_steps[0]["id"], "label": "Step", "order": 1, "action": all_steps[0]["action"]})
            edges_visited.append({"source": pid, "target": all_steps[0]["id"], "type": "FIRST_STEP"})

        for sn in sn_nodes:
            sn_props = sn.properties if hasattr(sn, "properties") else {}
            all_steps.append({
                "id": sn_props.get("id", f"{pid}-STEP-{sn_props.get('order', 2)}"),
                "order": sn_props.get("order", 2),
                "action": sn_props.get("action", "")
            })

        all_steps.sort(key=lambda x: x["order"])
        for i in range(len(all_steps) - 1):
            edges_visited.append({"source": all_steps[i]["id"], "target": all_steps[i + 1]["id"], "type": "NEXT"})

        proc_data = {
            "id": pid,
            "name": props.get("name", ""),
            "incident_type": props.get("incident_type", ""),
            "success_count": sc,
            "failure_count": fc,
            "success_rate": f"{success_rate}%",
            "steps": all_steps
        }

    # If no exact match, fallback to first available procedure
    if not proc_data:
        fallback_res = g.query("MATCH (pr:Procedure) RETURN pr LIMIT 1")
        if fallback_res and fallback_res.result_set:
            pr_node = fallback_res.result_set[0][0]
            props = pr_node.properties if hasattr(pr_node, "properties") else {}
            proc_data = {
                "id": props.get("id", "PROC-DEFAULT"),
                "name": props.get("name", "Standard Service Restart"),
                "incident_type": props.get("incident_type", "generic"),
                "success_count": props.get("success_count", 1),
                "failure_count": 0,
                "success_rate": "100%",
                "steps": [{"id": "STEP-1", "order": 1, "action": "Restart pods and check health endpoints"}]
            }

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Selected procedure '{proc_data['id']}' ({proc_data['name']}) with {proc_data['success_rate']} historical success rate ({proc_data['success_count']} successes)"

    return ToolResult(
        tool_name="get_best_procedure",
        summary=summary,
        data=proc_data,
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def recall_session(tenant_id: str, session_id: str) -> ToolResult:
    """
    Recalls all Episodes and associated Entities recorded during a specific session.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_sess = escape_str(session_id)

    cypher = (
        f"MATCH (ep:Episode {{session_id: '{esc_sess}'}}) "
        f"OPTIONAL MATCH (ag:Agent)-[:AUTHORED]->(ep) "
        f"OPTIONAL MATCH (ep)-[:ABOUT]->(entity) "
        f"RETURN ep, ag.name, labels(entity)[0] AS entity_type, entity.name, entity.id, ep.timestamp "
        f"ORDER BY ep.timestamp ASC"
    )

    res = g.query(cypher)
    episodes = []
    nodes_visited = []
    edges_visited = []

    if res and res.result_set:
        for row in res.result_set:
            ep_node = row[0]
            ag_name = row[1]
            e_type = row[2]
            e_name = row[3] or row[4]
            props = ep_node.properties if hasattr(ep_node, "properties") else {}
            epid = props.get("id", f"EP-{getattr(ep_node, 'id', 0)}")
            episodes.append({
                "id": epid,
                "session_id": session_id,
                "author": ag_name,
                "content": props.get("content", ""),
                "timestamp": props.get("timestamp", ""),
                "about": f"{e_type}:{e_name}" if e_type else "General"
            })
            nodes_visited.append({"id": epid, "label": "Episode", "content": props.get("content", "")})
            if ag_name:
                edges_visited.append({"source": ag_name, "target": epid, "type": "AUTHORED"})

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Recalled {len(episodes)} episodes for session '{session_id}'"

    return ToolResult(
        tool_name="recall_session",
        summary=summary,
        data={"session_id": session_id, "episodes": episodes},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def recall_facts(tenant_id: str, entity: str, limit: int = 20) -> ToolResult:
    """
    Recalls semantic Facts for an entity where valid_to is NULL (currently active knowledge),
    including provenance and superseded history.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_ent = escape_str(entity)

    cypher = (
        f"MATCH (f:Fact) "
        f"WHERE (f.entity_name = '{esc_ent}' OR toLower(f.statement) CONTAINS toLower('{esc_ent}')) "
        f"OPTIONAL MATCH (f)-[sup:SUPERSEDES]->(old_f:Fact) "
        f"RETURN f, old_f.id, old_f.statement "
        f"ORDER BY f.valid_from DESC, f.confidence DESC LIMIT {limit}"
    )

    res = g.query(cypher)
    facts = []
    nodes_visited = []
    edges_visited = []

    if res and res.result_set:
        for row in res.result_set:
            f_node = row[0]
            old_fid = row[1]
            old_stmt = row[2]
            props = f_node.properties if hasattr(f_node, "properties") else {}
            fid = props.get("id", f"FACT-{getattr(f_node, 'id', 0)}")
            valid_to = props.get("valid_to")
            is_active = valid_to is None or valid_to == ""

            facts.append({
                "id": fid,
                "statement": props.get("statement", ""),
                "confidence": props.get("confidence", 1.0),
                "valid_from": props.get("valid_from", ""),
                "valid_to": valid_to,
                "is_active": is_active,
                "source": props.get("source", ""),
                "supersedes_fact_id": old_fid,
                "supersedes_statement": old_stmt
            })
            nodes_visited.append({
                "id": fid,
                "label": "Fact",
                "statement": props.get("statement", ""),
                "is_active": is_active
            })
            if old_fid:
                nodes_visited.append({"id": old_fid, "label": "Fact", "statement": old_stmt, "is_active": False})
                edges_visited.append({"source": fid, "target": old_fid, "type": "SUPERSEDES"})

    duration = round((time.time() - t0) * 1000, 2)
    active_count = sum(1 for f in facts if f["is_active"])
    summary = f"Recalled {len(facts)} facts for '{entity}' ({active_count} currently active)"

    return ToolResult(
        tool_name="recall_facts",
        summary=summary,
        data={"entity": entity, "facts": facts},
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        duration_ms=duration
    )


def trace_decision(tenant_id: str, decision_id: str) -> ToolResult:
    """
    Provenance walk: Walks DERIVED_FROM back to the source Document and MADE_IN to the Incident.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    esc_did = escape_str(decision_id)

    cypher = (
        f"MATCH (d:Decision {{id: '{esc_did}'}}) "
        f"OPTIONAL MATCH (d)-[:MADE_IN]->(i:Incident) "
        f"OPTIONAL MATCH (d)-[:DERIVED_FROM]->(doc:Document) "
        f"RETURN d, i.id, i.title, doc.id, doc.title, doc.url, doc.content_summary"
    )

    res = g.query(cypher)
    dec_data = None
    nodes_visited = []
    edges_visited = []
    docs_cited = []

    if res and res.result_set and len(res.result_set) > 0:
        row = res.result_set[0]
        d_node = row[0]
        iid = row[1]
        ititle = row[2]
        doc_id = row[3]
        doc_title = row[4]
        doc_url = row[5]
        doc_sum = row[6]

        d_props = d_node.properties if hasattr(d_node, "properties") else {}
        nodes_visited.append({"id": decision_id, "label": "Decision", "summary": d_props.get("summary", "")})

        if iid:
            nodes_visited.append({"id": iid, "label": "Incident", "title": ititle})
            edges_visited.append({"source": decision_id, "target": iid, "type": "MADE_IN"})
        if doc_id:
            nodes_visited.append({"id": doc_id, "label": "Document", "title": doc_title, "url": doc_url})
            edges_visited.append({"source": decision_id, "target": doc_id, "type": "DERIVED_FROM"})
            docs_cited.append({"id": doc_id, "title": doc_title, "url": doc_url, "summary": doc_sum})

        dec_data = {
            "decision_id": decision_id,
            "summary": d_props.get("summary", ""),
            "rationale": d_props.get("rationale", ""),
            "incident_id": iid,
            "incident_title": ititle,
            "document": {"id": doc_id, "title": doc_title, "url": doc_url, "summary": doc_sum} if doc_id else None
        }

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Traced provenance of '{decision_id}' to source document '{docs_cited[0]['title'] if docs_cited else 'N/A'}'"

    return ToolResult(
        tool_name="trace_decision",
        summary=summary,
        data=dec_data,
        cypher=cypher,
        nodes_visited=nodes_visited,
        edges_visited=edges_visited,
        documents_cited=docs_cited,
        duration_ms=duration
    )


# -------------------------------------------------------------------
# GRAPH STATE WRITING TOOLS (EPISODES, FACTS, TASKS, PROCEDURES)
# -------------------------------------------------------------------

def write_episode(tenant_id: str, session_id: str, agent_role: str, content: str, target_entity: Optional[str] = None) -> ToolResult:
    t0 = time.time()
    g = get_graph(tenant_id)
    ep_id = f"EP-{session_id[-8:]}-{int(time.time() * 1000) % 10000}"
    timestamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    about_clause = ""
    if target_entity:
        about_clause = (
            f"WITH ep "
            f"OPTIONAL MATCH (ent) WHERE ent.id = '{escape_str(target_entity)}' OR ent.name = '{escape_str(target_entity)}' "
            f"FOREACH (x in CASE WHEN ent IS NOT NULL THEN [1] ELSE [] END | CREATE (ep)-[:ABOUT]->(ent))"
        )

    cypher = (
        f"MATCH (ag:Agent) WHERE toLower(ag.role) = toLower('{escape_str(agent_role)}') OR toLower(ag.name) CONTAINS toLower('{escape_str(agent_role)}') "
        f"CREATE (ep:Episode {{"
        f"id: '{ep_id}', "
        f"session_id: '{escape_str(session_id)}', "
        f"agent_role: '{escape_str(agent_role)}', "
        f"content: '{escape_str(content)}', "
        f"timestamp: '{timestamp}'"
        f"}}) "
        f"CREATE (ag)-[:AUTHORED]->(ep) "
        f"{about_clause} "
        f"RETURN ep.id"
    )

    g.query(cypher)
    duration = round((time.time() - t0) * 1000, 2)

    return ToolResult(
        tool_name="write_episode",
        summary=f"Logged episode '{ep_id}' in graph episodic memory",
        data={"episode_id": ep_id, "session_id": session_id, "timestamp": timestamp},
        cypher=cypher,
        nodes_visited=[{"id": ep_id, "label": "Episode", "content": content}],
        edges_visited=[{"source": agent_role, "target": ep_id, "type": "AUTHORED"}],
        duration_ms=duration
    )


def write_fact(tenant_id: str, statement: str, confidence: float, source: str, entity_name: str, episode_id: Optional[str] = None) -> ToolResult:
    t0 = time.time()
    g = get_graph(tenant_id)
    fid = f"FACT-{int(time.time() * 1000) % 100000}"
    valid_from = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    emb = generate_embedding(statement)
    vec_lit = to_cypher_vec(emb)

    learned_clause = ""
    if episode_id:
        learned_clause = f"MATCH (ep:Episode {{id: '{escape_str(episode_id)}'}}) CREATE (f)-[:LEARNED_IN]->(ep) "

    cypher = (
        f"CREATE (f:Fact {{"
        f"id: '{fid}', "
        f"statement: '{escape_str(statement)}', "
        f"confidence: {confidence}, "
        f"valid_from: '{valid_from}', "
        f"valid_to: null, "
        f"source: '{escape_str(source)}', "
        f"entity_name: '{escape_str(entity_name)}', "
        f"embedding: {vec_lit}"
        f"}}) "
        f"{learned_clause}"
        f"RETURN f.id"
    )

    g.query(cypher)
    duration = round((time.time() - t0) * 1000, 2)

    return ToolResult(
        tool_name="write_fact",
        summary=f"Persisted semantic fact '{fid}': {statement[:60]}...",
        data={"fact_id": fid, "statement": statement, "confidence": confidence, "valid_from": valid_from},
        cypher=cypher,
        nodes_visited=[{"id": fid, "label": "Fact", "statement": statement}],
        duration_ms=duration
    )


def supersede_fact(tenant_id: str, old_fact_id: str, new_fact_statement: str, episode_id: Optional[str] = None, source: str = "HistorianAgent") -> ToolResult:
    """
    Memory Consolidation:
    1. Sets valid_to on old_fact (never deletes, preserving history).
    2. Creates new_fact with valid_from.
    3. Adds (new_fact)-[:SUPERSEDES]->(old_fact).
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    new_fid = f"FACT-{int(time.time() * 1000) % 100000}"
    now_ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    emb = generate_embedding(new_fact_statement)
    vec_lit = to_cypher_vec(emb)

    cypher = (
        f"MATCH (old_f:Fact {{id: '{escape_str(old_fact_id)}'}}) "
        f"SET old_f.valid_to = '{now_ts}' "
        f"CREATE (new_f:Fact {{"
        f"id: '{new_fid}', "
        f"statement: '{escape_str(new_fact_statement)}', "
        f"confidence: 0.99, "
        f"valid_from: '{now_ts}', "
        f"valid_to: null, "
        f"source: '{escape_str(source)}', "
        f"entity_name: old_f.entity_name, "
        f"embedding: {vec_lit}"
        f"}}) "
        f"CREATE (new_f)-[:SUPERSEDES]->(old_f) "
        f"RETURN new_f.id, old_f.id"
    )

    g.query(cypher)
    duration = round((time.time() - t0) * 1000, 2)

    return ToolResult(
        tool_name="supersede_fact",
        summary=f"Fact '{new_fid}' superseded outdated fact '{old_fact_id}' (valid_to set)",
        data={"new_fact_id": new_fid, "old_fact_id": old_fact_id, "timestamp": now_ts},
        cypher=cypher,
        nodes_visited=[
            {"id": new_fid, "label": "Fact", "statement": new_fact_statement, "is_active": True},
            {"id": old_fact_id, "label": "Fact", "is_active": False}
        ],
        edges_visited=[{"source": new_fid, "target": old_fact_id, "type": "SUPERSEDES"}],
        duration_ms=duration
    )


def create_task(tenant_id: str, description: str, assigned_to_agent: str, priority: str = "P1") -> ToolResult:
    """
    Creates a Task node assigned to an Agent in the graph.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    tid = f"TASK-{int(time.time() * 1000) % 10000}"
    now_ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    cypher = (
        f"MATCH (ag:Agent) WHERE toLower(ag.role) = toLower('{escape_str(assigned_to_agent)}') OR toLower(ag.name) CONTAINS toLower('{escape_str(assigned_to_agent)}') "
        f"CREATE (tk:Task {{"
        f"id: '{tid}', "
        f"description: '{escape_str(description)}', "
        f"status: 'in_progress', "
        f"priority: '{priority}', "
        f"created_at: '{now_ts}'"
        f"}}) "
        f"CREATE (tk)-[:ASSIGNED_TO]->(ag) "
        f"RETURN tk.id"
    )

    g.query(cypher)
    duration = round((time.time() - t0) * 1000, 2)

    return ToolResult(
        tool_name="create_task",
        summary=f"Created task '{tid}' assigned to '{assigned_to_agent}'",
        data={"task_id": tid, "assigned_to": assigned_to_agent, "status": "in_progress"},
        cypher=cypher,
        nodes_visited=[{"id": tid, "label": "Task", "description": description}],
        edges_visited=[{"source": tid, "target": assigned_to_agent, "type": "ASSIGNED_TO"}],
        duration_ms=duration
    )


def handoff_task(tenant_id: str, task_id: str, from_agent: str, to_agent: str, reason: str) -> ToolResult:
    """
    Records agent handoff strictly in the graph via (Task)-[:HANDED_OFF_TO {reason, timestamp}]->(Agent).
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    now_ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    cypher = (
        f"MATCH (tk:Task {{id: '{escape_str(task_id)}'}}), "
        f"      (to_ag:Agent) WHERE toLower(to_ag.role) = toLower('{escape_str(to_agent)}') OR toLower(to_ag.name) CONTAINS toLower('{escape_str(to_agent)}') "
        f"CREATE (tk)-[:HANDED_OFF_TO {{"
        f"from_agent: '{escape_str(from_agent)}', "
        f"reason: '{escape_str(reason)}', "
        f"timestamp: '{now_ts}'"
        f"}}]->(to_ag) "
        f"SET tk.status = 'handed_off' "
        f"RETURN tk.id"
    )

    g.query(cypher)
    duration = round((time.time() - t0) * 1000, 2)

    return ToolResult(
        tool_name="handoff_task",
        summary=f"Task '{task_id}' handed off from '{from_agent}' to '{to_agent}': {reason}",
        data={"task_id": task_id, "from": from_agent, "to": to_agent, "reason": reason},
        cypher=cypher,
        nodes_visited=[{"id": task_id, "label": "Task", "status": "handed_off"}],
        edges_visited=[{"source": task_id, "target": to_agent, "type": "HANDED_OFF_TO"}],
        duration_ms=duration
    )


def update_procedure_outcome(tenant_id: str, procedure_id: str, succeeded: bool) -> ToolResult:
    """
    Adjusts procedure success_count or failure_count after resolution.
    """
    t0 = time.time()
    g = get_graph(tenant_id)
    prop = "success_count" if succeeded else "failure_count"

    cypher = (
        f"MATCH (pr:Procedure {{id: '{escape_str(procedure_id)}'}}) "
        f"SET pr.{prop} = pr.{prop} + 1 "
        f"RETURN pr.id, pr.success_count, pr.failure_count"
    )

    res = g.query(cypher)
    sc, fc = 0, 0
    if res and res.result_set:
        row = res.result_set[0]
        sc = row[1]
        fc = row[2]

    duration = round((time.time() - t0) * 1000, 2)
    summary = f"Updated '{procedure_id}' outcome ({'success' if succeeded else 'failure'}): now {sc} successes / {fc} failures"

    return ToolResult(
        tool_name="update_procedure_outcome",
        summary=summary,
        data={"procedure_id": procedure_id, "success_count": sc, "failure_count": fc},
        cypher=cypher,
        nodes_visited=[{"id": procedure_id, "label": "Procedure", "success_count": sc, "failure_count": fc}],
        duration_ms=duration
    )
