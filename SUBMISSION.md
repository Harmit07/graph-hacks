# 🏆 Graph Hacks Hackathon Submission

## 📋 Project Information

- **Project Title**: **Mnemo** — Explainable Multi-Agent Incident Response on FalkorDB
- **Short Pitch**: *"An on-call team of AI agents that remembers every past outage, who fixed it, and what worked, and can show the exact graph path behind every answer."*
- **Primary Track**: **Track 02: Agent Memory and Coordination**
- **Secondary Tracks**:
  - **Track 01**: Agents Using Graph Queries / Algorithms as Tools via MCP
  - **Track 03**: Who Owns/Knows What & Decisions Traced Back to Source
- **Author / Team**: Harmit Jetani (Solo)
- **Repository**: [https://github.com/harmitjetani/graph-hacks](https://github.com/harmitjetani/graph-hacks)

---

## 🎯 Track Mapping & Implementation Evidence

### 1. Track 02 (Primary): Agent Memory and Coordination
- **Tripartite Graph Memory Architecture**:
  - **Episodic**: `Episode` nodes tagged with `session_id`, `agent`, and `[:ABOUT]->(Incident|Service)`.
  - **Semantic**: `Fact` nodes featuring `valid_from`, `valid_to`, `confidence`, and `[:SUPERSEDES]->(Fact)` edges. Obsolete facts expire cleanly without losing audit lineage.
  - **Procedural**: `Procedure` and `Step` nodes with live `success_count` and `failure_count`, evaluated dynamically via historical win rates.
- **Pure Graph Coordination**:
  - Agents share **zero in-memory state**.
  - All task routing and handoffs are persisted through `(Task)-[:ASSIGNED_TO]->(Agent)` and `(Task)-[:HANDED_OFF_TO]->(Agent)` edges.
- **Session 2 Memory Recall**:
  - Outage resolution in Session 1 is consolidated by the **Historian Agent**.
  - When Session 2 begins with a brand-new session ID and **zero chat context in the prompt**, the agents visibly recall the prior incident, the engineer who fixed it, and the procedure that succeeded.

### 2. Track 01: MCP Graph Tools & Algorithms
- Real Python **Model Context Protocol (MCP)** server providing 14 graph tools:
  - `find_similar_incidents(symptoms, service)`: Vector search + text filtering.
  - `blast_radius(service, depth)`: Variable-length Cypher traversal over `DEPENDS_ON`.
  - `shortest_dependency_path(from_service, to_service)`: FalkorDB `shortestPath()`.
  - `critical_services()`: PageRank centrality (`algo.pageRank` with NetworkX fallback).
  - `service_communities()`: Community detection and connected components (`algo.wcc`).
  - `who_knows_about(service)`: Top engineers ranked by past `[:WORKED_ON]` outages and team ownership.
  - `get_best_procedure(incident_type, service)`: Win-rate scored remediation runbooks.
  - `supersede_fact(old_fact_id, new_statement)`: Semantic memory mutation.
  - `trace_decision(decision_id)`: Provenance path walking back to root documents.

### 3. Track 03: Ownership, Knowledge & Decision Provenance
- **Ownership Graph**: Maps `(Person)-[:MEMBER_OF]->(Team)-[:OWNS]->(Service)`.
- **Experience Graph**: Maps `(Person)-[:WORKED_ON]->(Incident)-[:AFFECTED]->(Service)`, identifying true operational experts based on outage history.
- **Document Provenance**: Every `Decision` links `[:MADE_IN]->(Incident)` and `[:DERIVED_FROM]->(Document)`. Every recommendation cites its source document or post-mortem.

---

## 💻 Tech Stack

| Component | Technology | Rationale |
|---|---|---|
| **Context & Graph Layer** | **FalkorDB** (`falkordb/falkordb:latest`) | Ultra-fast Redis-based graph database with openCypher, graph algorithms, vector indexing, and native multi-graph support. |
| **Backend API** | **Python 3.11+ / FastAPI** | Async endpoints, Server-Sent Events (SSE) for streaming agent steps, and Pydantic V2 validation. |
| **Agent Framework** | **OpenRouter API + Deterministic MOCK_LLM** | Tool-use agent loop with OpenRouter API (supporting free models like Llama 3.3 70B & Gemini 2.0 Flash) and scripted mock mode (`MOCK_LLM=true`) guaranteeing zero offline failures. |
| **Tool Protocol** | **Model Context Protocol (MCP)** | Standardized tool specification returning results + full Cypher trace metadata. |
| **Frontend UI** | **Vite + React 19 + TypeScript + Tailwind CSS** | Cyber-dark, operations-center aesthetic with glassmorphism, animated glow badges, and custom scrollbars. |
| **Graph Canvas** | **Cytoscape.js** | Interactive network canvas with glowing path highlights, custom node styles, and zoom controls. |
| **Deployment / Infra** | **Docker Compose** | One-command orchestrated environment (`falkordb`, `backend`, `frontend`). |

---

## 📊 Measured Benchmark Results

Genuine measured numbers from `benchmark_results.json` executed on Docker FalkorDB:

- **Total Parallel Requests**: 20 multi-agent traversals
- **Concurrent Workers**: 8
- **Throughput**: **10.19 req / second**
- **Latency (p50)**: **60.07 ms**
- **Latency (p90)**: **1956.18 ms**
- **Latency (p95)**: **1958.33 ms**
- **Tenants Tested**: `tenant_acme` and `tenant_globex` simultaneously
- **Tenant Isolation**: Verified mathematically 0 leaked nodes or incidents

---

## 🔗 Deliverables & Links Checklist

- [x] **Complete Working Code**: In git repository root.
- [x] **README.md**: Includes problem statement, architecture diagrams (Mermaid), data model, setup guide, and 5-step demo walkthrough.
- [x] **DEMO_SCRIPT.md**: Timed 2-3 minute presentation script for judges.
- [x] **BLOG_POST.md**: ~1000-word technical article *"How I Gave My AI Agents a Memory They Can Explain, Using FalkorDB"*.
- [x] **SUBMISSION.md**: This submission document.
- [x] **Automated Tests**: 7/7 Pytest tests passing (`PYTHONPATH=backend pytest backend/tests/`).
- [x] **One-Command Reset**: `./scripts/reset_demo.sh`
- [x] **Docker Compose**: `cp .env.example .env && docker compose up --build`

---

## ✅ Final Hackathon Requirements Checklist

| Requirement | Status | Verification Detail |
|---|:---:|---|
| **FalkorDB as Context Layer** | ✅ PASS | FalkorDB is the sole context and state store; no external DB or in-memory blackboard. |
| **Multi-Tenancy** | ✅ PASS | Multi-graph isolation: `tenant_acme` (e-commerce/payments) and `tenant_globex` (data platform). |
| **Graph Shapes Agent Actions** | ✅ PASS | Agent routing, blast radius, runbook selection, and knowledge updates all query/mutate graph state. |
| **Explainable Traces** | ✅ PASS | Every answer includes tool calls, Cypher queries, visited nodes/edges, and source document links. |
| **Session 2 Memory Recall** | ✅ PASS | Verifiably recalls prior resolution and SME without conversational history in the prompt. |
| **Deterministic Demo (MOCK_LLM)** | ✅ PASS | Enabled by default; works 100% offline without requiring paid API keys or risking rate limits. |
| **Automated Benchmarks** | ✅ PASS | Scripted benchmark writing real p50/p95 latency measurements to `benchmark_results.json`. |
| **Clean Code Quality** | ✅ PASS | Strict typing, Pydantic V2 models, modular structure, and 100% passing tests. |
