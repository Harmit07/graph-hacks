# 🧠 Mnemo: Explainable Multi-Agent Incident Response on FalkorDB

[![Hackathon](https://img.shields.io/badge/Graph_Hacks-WeMakeDevs_x_FalkorDB-6366F1.svg)](https://wemakedevs.com)
[![Track 02](https://img.shields.io/badge/Primary_Track-02:_Agent_Memory_%26_Coordination-06B6D4.svg)]()
[![Track 01 & 03](https://img.shields.io/badge/Tracks-01:_MCP_Tools_%7C_03:_Provenance-10B981.svg)]()
[![FalkorDB](https://img.shields.io/badge/Context_Layer-FalkorDB_Multi--Graph-E11D48.svg)](https://falkordb.com)
[![Status](https://img.shields.io/badge/Tests-7%2F7_Passing-emerald.svg)]()

> **"An on-call team of AI agents that remembers every past outage, who fixed it, and what worked, and can show the exact graph path behind every answer."**

---

## 📌 Executive Summary

Modern AI incident response bots typically rely on unstructured vector search over disparate runbooks or ephemeral conversation memory. When an alert fires:
- Context is lost between on-call sessions.
- In-memory blackboards fail when agents coordinate concurrently.
- Hallucinations cannot be audited or traced back to source documentation.
- Stale procedures are recommended repeatedly because bots lack dynamic procedural scoring.

**Mnemo** solves this by turning **FalkorDB** into the primary context and coordination layer for an on-call team of 4 specialized AI agents. The graph does not sit on the side—**it directly dictates what agents investigate, who they assign work to, which runbooks they propose, and how organizational memory consolidates after every incident.**

```
                                  ┌─────────────────────────────┐
                                  │      Incoming Alert         │
                                  │ "checkout latency spiking"   │
                                  └──────────────┬──────────────┘
                                                 │
                                                 ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                 FalkorDB Context Layer                                  │
│                                                                                         │
│  [Episode: Session 1] ───► [:ABOUT] ───► (Incident: INC-101) ───► [:AFFECTED] ───► (Service)
│          │                                        │                                │    
│          ▼                                        ▼                                ▼    
│    (Triage Agent)                          [:RESOLVED_BY]                   [:DEPENDS_ON]
│          │                                        │                                │    
│    [:ASSIGNED_TO]                                 ▼                                ▼    
│          │                                (Procedure: PROC-01)              (stripe-router)
│          ▼                                [Score: 92.3% win]                       │    
│   (Investigator Agent) ──[:HANDED_OFF_TO]──► (Responder Agent)              [:OWNS] (Team)
│                                                   │                                │    
│                                                   ▼                                ▼    
│  [Consolidation] ◄─── (Historian Agent) ◄─── Incident Solved               (Principal SRE)
│          │                                                                              
│          ├─► [:SUPERSEDES] ──► (Fact: "DB pool size = 150", valid_to: 2026-10-12)      
│          └─► Creates (Fact: "DB pool size = 300", valid_to: null, valid_from: now)     
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Hackathon Track Mapping

| Track | Requirement | How Mnemo Implements It |
|---|---|---|
| **Track 02 (Primary)**<br>Agent Memory & Coordination | Agents follow connections, remember across sessions, and share state through the graph without in-memory stores. | **Tripartite Memory Architecture**:<br>• **Episodic**: `Episode` nodes tagged by session, agent, and incident.<br>• **Semantic**: `Fact` nodes with `valid_from`, `valid_to`, and `[:SUPERSEDES]` relationships where outdated facts expire without losing history.<br>• **Procedural**: `Procedure` and `Step` nodes dynamically scored by historical incident resolution success rate (`success_count / (success_count + failure_count + 1)`).<br>• **Coordination**: Agents hand off work exclusively by writing `(Task)-[:ASSIGNED_TO]->(Agent)` and `(Task)-[:HANDED_OFF_TO]->(Agent)` edges. |
| **Track 01**<br>MCP Graph Tools & Algorithms | Agents invoke graph queries and algorithms through a real Model Context Protocol (MCP) server. | Implements a complete Python MCP Server exposing **14 tool primitives** including PageRank (`algo.pageRank`), Breadth-First Search (`algo.bfs`), Blast Radius variable-length traversals, Shortest Dependency Paths, Community Detection, and hybrid Vector Search. |
| **Track 03**<br>Ownership & Provenance Audit | Tracing who owns/knows what and verifying decisions back to source documentation. | Full provenance chain: Every `Decision` node links `[:MADE_IN]->(Incident)` and `[:DERIVED_FROM]->(Document)`. `who_knows_about()` traverses past `[:WORKED_ON]` outage graphs combined with `[:OWNS]` and `[:MEMBER_OF]` team topologies to rank true subject matter experts. |

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph UI ["Modern Cyber-Dark Web Frontend (React + TypeScript + Tailwind + Cytoscape.js)"]
        Canvas["Interactive Cytoscape Canvas\n(Glowing Subgraph Path Highlight)"]
        Timeline["Agent Activity Timeline\n(Live SSE Step Streaming)"]
        TracePanel["Explainable Trace & Cypher Inspector"]
        MemTabs["Tripartite Memory Panel\n(Episodic / Semantic / Procedural)"]
        TaskBrd["Graph Task Board\n(Agent Handoff Traversal)"]
    end

    subgraph Backend ["FastAPI Async Server (:8000)"]
        SSE["SSE Event Broadcaster (/api/incidents/stream)"]
        Orchestrator["Multi-Agent Coordinator"]
        Bench["Concurrency Benchmark Suite (/api/benchmark)"]
        IsoProof["Isolation Verifier (/api/tenants/verify-isolation)"]
    end

    subgraph MCP ["MCP Server Tools (Model Context Protocol)"]
        T1["blast_radius()"]
        T2["critical_services() (PageRank)"]
        T3["who_knows_about()"]
        T4["get_best_procedure()"]
        T5["supersede_fact()"]
        T6["shortest_dependency_path()"]
    end

    subgraph Agents ["Autonomous Agent Swarm (No In-Memory Shared State)"]
        Triage["1. Triage Agent\n(Incident Ingestion & Similar Outages)"]
        Investigator["2. Investigator Agent\n(Blast Radius & Root-Cause Graph Walk)"]
        Responder["3. Responder Agent\n(Runbook Scoring & Mitigation)"]
        Historian["4. Historian Agent\n(Post-Mortem Memory Consolidation)"]
    end

    subgraph FalkorDB ["FalkorDB Multi-Tenant Instance (:6379)"]
        subgraph TenantA ["tenant_acme (E-Commerce & Payments)"]
            GraphA["35 Services | 22 Engineers | 5 Teams\nIncidents | Facts | Procedures | Tasks"]
        end
        subgraph TenantB ["tenant_globex (Data Platform & Lakehouse)"]
            GraphB["35 Services | 11 Engineers | 5 Teams\nIncidents | Facts | Procedures | Tasks"]
        end
    end

    UI <-->|HTTP / SSE| Backend
    Backend --> Orchestrator
    Orchestrator --> Agents
    Agents <-->|Graph Tool Calls| MCP
    MCP <-->|Cypher Queries & Vector Traversal| FalkorDB
    Backend <--> IsoProof
    IsoProof <--> FalkorDB
```

---

## 📊 Graph Data Model

Each tenant resides in its own isolated multi-graph (`tenant_<id>`).

```mermaid
erDiagram
    Service ||--o{ Service : DEPENDS_ON
    Team ||--o{ Service : OWNS
    Person ||--o{ Team : MEMBER_OF
    Person ||--o{ Incident : WORKED_ON
    Incident ||--o{ Service : AFFECTED
    Incident ||--o{ Service : CAUSED_BY
    Incident ||--o{ Procedure : RESOLVED_BY
    Procedure ||--o{ Step : FIRST_STEP
    Step ||--o{ Step : NEXT
    Decision ||--o{ Incident : MADE_IN
    Decision ||--o{ Document : DERIVED_FROM
    Episode ||--o{ Incident : ABOUT
    Episode ||--o{ Service : ABOUT
    Agent ||--o{ Episode : AUTHORED
    Fact ||--o{ Episode : LEARNED_IN
    Fact ||--o{ Fact : SUPERSEDES
    Task ||--o{ Agent : ASSIGNED_TO
    Task ||--o{ Agent : HANDED_OFF_TO
    Task ||--o{ Task : BLOCKS
```

### Node Schema & Memory Types

| Node Label | Core Properties | Memory Role | Description |
|---|---|---|---|
| `Service` | `name`, `tier`, `language`, `repo`, `status`, `description`, `embedding` | Entity | Topology microservices across tiers (Tier 0 critical to Tier 3 peripheral). |
| `Incident` | `id`, `title`, `severity`, `status`, `summary`, `created_at`, `resolved_at`, `embedding` | Episodic / Semantic | Outage events with root cause links and symptoms. |
| `Episode` | `id`, `session_id`, `summary`, `agent`, `created_at` | **Episodic Memory** | What an agent did or observed during a specific on-call session. |
| `Fact` | `id`, `statement`, `confidence`, `valid_from`, `valid_to`, `source`, `entity_name`, `embedding` | **Semantic Memory** | Verified environmental truths. Outdated facts receive `valid_to` timestamps and are linked via `[:SUPERSEDES]`—never deleted. |
| `Procedure` | `id`, `name`, `incident_type`, `success_count`, `failure_count`, `avg_duration_min` | **Procedural Memory** | Remediation runbooks scored dynamically by verified historical success rate. |
| `Step` | `id`, `order`, `action`, `command`, `timeout_seconds` | Procedural Memory | Ordered executable remediation steps linked by `[:NEXT]`. |
| `Decision` | `id`, `summary`, `timestamp`, `rationale` | Provenance Audit | Decisions made during an outage, linked back to `Document` sources. |
| `Task` | `id`, `description`, `priority`, `status`, `created_at` | Coordination | Graph-persisted agent workload, passed between agents via `[:HANDED_OFF_TO]`. |

---

## ⚡ Multi-Agent Coordination Loop (Zero In-Memory State)

Mnemo eliminates in-memory shared blackboards. If the backend process crashes mid-incident, any agent can resume by reading FalkorDB:

1. **Alert Arrives**: An on-call trigger (e.g., *"checkout latency is spiking and payment confirmations are delayed"*) is received.
2. **Triage Agent**:
   - Queries FalkorDB vector and text indexes for similar past incidents (`find_similar_incidents`).
   - Creates `Incident` and initial `Task` nodes in FalkorDB.
   - Evaluates blast radius and assigns investigation by writing `(Task)-[:HANDED_OFF_TO]->(Investigator)`.
3. **Investigator Agent**:
   - Walks `(Service)-[:DEPENDS_ON*1..3]->(Target)` to compute blast radius and upstream dependencies.
   - Executes PageRank centrality to identify bottleneck dependencies.
   - Runs `who_knows_about(service)` to find engineers who previously mitigated similar outages.
   - Hands off to Responder: `(Task)-[:HANDED_OFF_TO]->(Responder)`.
4. **Responder Agent**:
   - Queries procedural memory via `get_best_procedure()`.
   - Scores candidates using:
     $$\text{Score} = \frac{\text{success\_count}}{\text{success\_count} + \text{failure\_count} + 1}$$
   - Synthesizes mitigation steps with full provenance and document citation.
5. **Historian Agent (Post-Incident Memory Consolidation)**:
   - Increments `success_count` on the applied procedure.
   - Writes post-mortem `Episode` nodes linked to the session.
   - Identifies changed system state (e.g., connection pool enlarged from 150 to 300).
   - Calls `supersede_fact()`, timestamping `valid_to` on the old fact and creating `(new_fact)-[:SUPERSEDES]->(old_fact)`.

---

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose
- *Optional for local dev*: Python 3.11+ and Node.js 18+

### 1. One-Command Launch (Docker Compose)
Clone the repository and launch the full stack:

```bash
git clone https://github.com/harmitjetani/graph-hacks.git
cd graph-hacks

# 1. Copy environment template
cp .env.example .env

# 2. Launch FalkorDB, FastAPI Backend, and Vite Frontend
docker compose up --build
```

- **Frontend UI**: [http://localhost:3000](http://localhost:3000)
- **Backend API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **FalkorDB Instance**: `localhost:6379`

### 2. Local Development (Alternative)

**Backend:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt

# Start FalkorDB container
docker run -d -p 6379:6379 --name falkordb-dev falkordb/falkordb:latest

# Seed multi-tenant data
./scripts/seed.sh

# Run FastAPI dev server
uvicorn app.main:app --app-dir backend --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
# App opens on http://localhost:5173 (proxied to backend on :8000)
```

### ⚙️ LLM Configuration (OpenRouter & Free Models)
Mnemo supports both live LLM reasoning via **OpenRouter** and a 100% deterministic offline demo mode:
- **Offline Demo Mode (Default)**: Leave `MOCK_LLM=true` in `.env`. Agents execute verified deterministic graph traversals without any external API keys or rate limits.
- **Live OpenRouter Mode**: Set `MOCK_LLM=false` and provide your `OPENROUTER_API_KEY` in `.env`.
  - Works with **100% free models** on OpenRouter:
    - `meta-llama/llama-3.3-70b-instruct:free` (Default)
    - `google/gemini-2.0-flash-exp:free`
    - `deepseek/deepseek-r1:free`
  - Or any model on OpenRouter by updating `LLM_MODEL`.

---

## 🎬 The 5-Step Demo Walkthrough

### Step 1: Session 1 Outage (Live Traversal & Explainable Trace)
1. Open the UI at [http://localhost:3000](http://localhost:3000) (Default tenant: `tenant_acme`).
2. Click **"1. Run Session 1 Demo (Checkout Alert)"**.
3. Watch the **Cytoscape Canvas** illuminate as agents traverse `payment-gateway`, `payment-router`, and `stripe-connector`.
4. Observe the **Agent Activity Timeline** streaming live SSE steps.
5. Inspect the **Answer & Trace Panel**: review the exact Cypher query, visited node IDs, and cited runbook `PROC-PAY-01`.

### Step 2: Resolve Outage & Historian Consolidation
1. Click **"Mark Resolved & Consolidate Memory"** in the Answer Panel.
2. The **Historian Agent** executes:
   - Updates `PROC-PAY-01` (`success_count` increments from 12 to 13).
   - Creates a new `Fact` asserting connection pool configuration was raised.
   - Marks the old Fact as superseded with `valid_to` set.
   - Persists a new `Episode` node.
3. Switch to the **Memory Panel** -> **Semantic** tab: see the glowing green active fact and the superseded fact with its timestamp and lineage.

### Step 3: Session 2 (Pure Graph Recall Without Chat History)
1. Click **"New Session"** (generates a completely new session ID; zero chat context passed to the LLM).
2. Click **"2. Run Session 2 Demo (Pure Graph Recall)"**.
3. The agents immediately recall:
   - Outage `INC-ACME-01` and its resolution.
   - The engineer who resolved it (**Lucas Silva**).
   - The winning procedure `PROC-PAY-01` with its updated 92.9% success score.
4. The **Memory Recall Panel** highlights the exact FalkorDB path that supplied the answer.

### Step 4: Multi-Tenant Concurrency Benchmark
1. Click **"Benchmark"** in the top navigation bar.
2. Click **"Run Multi-Tenant Benchmark (20 Workers)"**.
3. Agents execute concurrent parallel traversals across `tenant_acme` and `tenant_globex`.
4. Review genuine, measured latencies:
   - **Throughput**: ~10.19 req/sec
   - **p50 Latency**: ~60.07 ms
   - **p95 Latency**: ~1958 ms
   - Results are automatically recorded to `benchmark_results.json`.

### Step 5: Multi-Tenant Isolation Proof
1. Click **"Isolation Proof"** in the navigation bar.
2. The modal runs cross-tenant query probes:
   - Queries `stripe-connector` (exclusive to `tenant_acme`) from `tenant_globex` -> **0 nodes returned**.
   - Queries `flink-processor` (exclusive to `tenant_globex`) from `tenant_acme` -> **0 nodes returned**.
   - Verifies 0 cross-tenant incident leaks (`leak_count = 0`).

---

## 🛠️ CLI Convenience Scripts

| Script | Purpose | Command |
|---|---|---|
| **Demo Reset** | One-command reset that restores all tenant graphs to clean initial state. | `./scripts/reset_demo.sh` |
| **Database Seed** | Re-seeds both `tenant_acme` and `tenant_globex` with full topologies. | `./scripts/seed.sh` |
| **Concurrency Benchmark** | Runs the automated multi-tenant stress test and writes `benchmark_results.json`. | `./scripts/benchmark.sh` |
| **Test Suite** | Executes Pytest verifying blast radius, procedure scoring, supersede logic, and tenant isolation. | `PYTHONPATH=backend pytest backend/tests/` |

---

## 🧪 Automated Test Suite

All 7 core invariant tests pass against FalkorDB:

```bash
$ PYTHONPATH=backend pytest backend/tests/ -v

backend/tests/test_blast_radius.py::test_blast_radius_depth_traversal PASSED
backend/tests/test_blast_radius.py::test_critical_services_pagerank PASSED
backend/tests/test_e2e_mock_flow.py::test_e2e_mock_agent_flow PASSED
backend/tests/test_procedure_scoring.py::test_procedure_scoring_formula PASSED
backend/tests/test_supersede_facts.py::test_supersede_facts_lifecycle PASSED
backend/tests/test_tenant_isolation.py::test_multi_graph_tenant_isolation PASSED
backend/tests/test_tenant_isolation.py::test_cross_tenant_isolation_proof_endpoint PASSED

============================== 7 passed in 7.18s ===============================
```

---

## 📂 Repository Structure

```
graph-hacks/
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   │   ├── models.py            # Pydantic schemas for steps, traces & events
│   │   │   └── orchestrator.py      # Triage, Investigator, Responder & Historian
│   │   ├── api/
│   │   │   ├── routes.py            # FastAPI endpoints, SSE streaming, isolation & reset
│   │   │   └── benchmark.py         # Multi-tenant concurrent stress test runner
│   │   ├── db/
│   │   │   ├── connection.py        # FalkorDB client & tenant selector
│   │   │   ├── schema.py            # Node property & 384-dim vector indexes
│   │   │   ├── embeddings.py        # FastEmbed / local normalized embeddings
│   │   │   └── seed.py              # Full ACME & GLOBEX enterprise seed topologies
│   │   ├── mcp/
│   │   │   ├── tools.py             # 14 graph tools returning structured trace metadata
│   │   │   └── server.py            # Model Context Protocol tool registry
│   │   ├── config.py                # Environment configuration (Pydantic V2)
│   │   └── main.py                  # FastAPI application entrypoint & lifecycle
│   ├── tests/                       # Complete Pytest validation suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GraphCanvas.tsx      # Cytoscape.js interactive visualization
│   │   │   ├── AgentTimeline.tsx    # Streaming agent step & tool execution feed
│   │   │   ├── AnswerTracePanel.tsx # Explainable Cypher and provenance display
│   │   │   ├── MemoryPanel.tsx      # Episodic, Semantic & Procedural tabs
│   │   │   ├── TaskBoard.tsx        # Graph task handoff visualization
│   │   │   ├── SessionControls.tsx  # Outage trigger & new session dispatch
│   │   │   ├── IsolationModal.tsx   # Cryptographic isolation verification modal
│   │   │   ├── BenchmarkModal.tsx   # Concurrency benchmark launcher & stats
│   │   │   └── Navbar.tsx           # Tenant switcher & status badges
│   │   ├── App.tsx                  # Master application orchestrator
│   │   ├── types.ts                 # TypeScript interfaces
│   │   └── index.css                # Custom dark ops theme & animations
│   ├── nginx.conf                   # Reverse proxy for API & SSE streaming
│   ├── Dockerfile
│   └── package.json
├── scripts/
│   ├── seed.sh                      # Database seeding script
│   ├── reset_demo.sh                # One-command demo state reset
│   └── benchmark.sh                 # Benchmark runner
├── docker-compose.yml               # Unified multi-container deployment
├── .env.example                     # Environment template (100% secret-safe)
├── benchmark_results.json           # Genuine measured benchmark figures
├── DEMO_SCRIPT.md                   # 2-3 minute timed presentation script
├── BLOG_POST.md                     # 1000-word engineering narrative
└── SUBMISSION.md                    # Official hackathon submission manifest
```

---

## 🛡️ License & Acknowledgments

Built for the **Graph Hacks: Give Your AI Agents Real Context** Hackathon (WeMakeDevs x FalkorDB, Oct 15-18, 2026).  
Licensed under the [Apache 2.0 License](LICENSE).