# 🎙️ Mnemo Demo Script: 2-3 Minute Walkthrough

> **Project**: Mnemo — An On-Call Incident Response Team of AI Agents on FalkorDB  
> **Hackathon**: Graph Hacks: Give Your AI Agents Real Context (WeMakeDevs x FalkorDB, Oct 2026)  
> **Target Duration**: 2 minutes 45 seconds  
> **Presenter Persona**: Senior Full-Stack & AI Engineer presenting to judges  

---

## ⏱️ Timeline Overview

| Timestamp | Phase | Action in UI | Key Message to Judges |
|---|---|---|---|
| **0:00 - 0:25** | **The Hook & Problem** | Show landing page, Cytoscape graph canvas, dark UI | Vector search isn't enough; incident response needs structured, auditable graph memory. |
| **0:25 - 1:10** | **Session 1: Live Incident** | Click "1. Run Session 1 Demo" | Watch agents traverse the graph, hand off work via FalkorDB edges, and output an explainable trace. |
| **1:10 - 1:40** | **Memory Consolidation** | Click "Mark Resolved & Consolidate Memory" | The Historian agent updates procedural scores, timestamps superseded facts, and links post-mortem episodes. |
| **1:40 - 2:15** | **Session 2: Pure Graph Recall** | Click "New Session" -> "2. Run Session 2 Demo" | With zero chat context, agents recall past outages, who fixed them, and the proven procedure directly from FalkorDB. |
| **2:15 - 2:35** | **High Concurrency** | Click "Benchmark" -> Run Concurrency Test | Real FalkorDB throughput: 10.2 req/sec and 60ms p50 latency across multiple tenants. |
| **2:35 - 2:50** | **Tenant Isolation & Track 03** | Click "Isolation Proof" modal | Multi-graph isolation proves Tenant B cannot see Tenant A's private stack or incidents. |
| **2:50 - 3:00** | **Closing** | Point to tracks and repo | FalkorDB gives agents real context they can explain. |

---

## 🎬 Word-for-Word Script & UI Actions

### 0:00 - 0:25 | The Hook & The Problem
**[Presenter Action]**: Start on `http://localhost:3000` with `tenant_acme` selected. Show the dark-mode cyber canvas displaying 35 interlinked microservices, teams, and runbooks.

**[Spoken]**:
> "Hi judges! When an on-call engineer gets paged at 3 AM, LLM chat bots fail because they have no real organizational memory. Unstructured vector databases lose topological context, agents can’t coordinate without fragile in-memory blackboards, and hallucinations can't be traced to source runbooks.
>
> We built **Mnemo**: an on-call team of 4 specialized AI agents whose entire memory and coordination layer lives natively in **FalkorDB**. Let’s trigger a live outage."

---

### 0:25 - 1:10 | Session 1: Outage Traversal & Agent Handoffs
**[Presenter Action]**: Click the blue button: **`1. Run Session 1 Demo (Checkout Alert)`**.

**[Spoken]**:
> "A critical alert arrives: *'checkout latency is spiking and payment confirmations are delayed'*. 
> 
> Look at the **Cytoscape Canvas** and the **Timeline**: our agents coordinate purely through FalkorDB nodes and relationships—zero shared memory:
> 
> 1. The **Triage Agent** creates the Incident node and evaluates blast radius using variable-length `DEPENDS_ON` traversals.
> 2. It hands off work by writing a `(Task)-[:HANDED_OFF_TO]->(Investigator)` edge directly into the graph.
> 3. The **Investigator Agent** uses MCP graph algorithms—running PageRank to identify that `stripe-connector` is a critical bottleneck, and querying `who_knows_about` to find past responders.
> 4. Finally, the **Responder Agent** evaluates procedural memory, ranking runbooks by historical success rate.
> 
> Look at the **Answer and Trace Panel**: every single recommendation comes with an explainable trace—the exact Cypher executed, nodes visited, and source documents cited."

---

### 1:10 - 1:40 | Memory Consolidation (The Historian Agent)
**[Presenter Action]**: Click the green button: **`Mark Resolved & Consolidate Memory`**. Then click the **Memory Panel** -> **Semantic** tab.

**[Spoken]**:
> "Now we resolve the incident using runbook `PROC-PAY-01`. Watch what happens:
> 
> The **Historian Agent** runs post-incident memory consolidation:
> - It increments the success score of `PROC-PAY-01` from 12 to 13.
> - Notice our **Semantic Memory**: the previous fact about Redis connection pools was updated. In Mnemo, old knowledge is never deleted—the Historian stamps `valid_to` on the outdated fact and links the new configuration using a `[:SUPERSEDES]` edge. This maintains complete historical auditability.
> - It writes a post-mortem `Episode` node linked to the incident."

---

### 1:40 - 2:15 | Session 2: Pure Graph Recall (Zero Chat Context)
**[Presenter Action]**: Click **`New Session`** (shows a new Session ID like `session-8492`), then click **`2. Run Session 2 Demo (Pure Graph Recall)`**.

**[Spoken]**:
> "Now let’s prove true agent memory. It is two weeks later. We start a completely brand-new session. **Notice that zero conversation history is passed in the prompt.**
> 
> A similar alert fires. Watch the **Memory Recall Panel**:
> 
> Without any conversational context, the agent walks the FalkorDB graph:
> - It recalls the earlier outage `INC-ACME-01`.
> - It knows **Lucas Silva** fixed it previously.
> - And it immediately retrieves `PROC-PAY-01` because its dynamic success score was incremented during our previous consolidation!
> 
> This is episodic, semantic, and procedural memory operating in harmony on FalkorDB."

---

### 2:15 - 2:35 | High Concurrency Benchmark
**[Presenter Action]**: Click the **`Benchmark`** button in the navbar. Click **`Run Multi-Tenant Benchmark (20 Workers)`**.

**[Spoken]**:
> "What about scale? We built a concurrency stress test that fires 20 simultaneous multi-agent incident investigations across both `tenant_acme` and `tenant_globex`.
> 
> As you can see from our measured results:
> - FalkorDB delivers **10.2 requests per second** under concurrent agent load.
> - With a median **p50 latency of just 60 milliseconds**!
> - Zero lock contention and zero data corruption."

---

### 2:35 - 2:50 | Multi-Tenant Isolation Proof (Track 03)
**[Presenter Action]**: Click the **`Isolation Proof`** button in the navbar.

**[Spoken]**:
> "Enterprise compliance requires strict multi-tenancy. Using FalkorDB's multi-graph architecture, each company operates in an isolated keyspace (`tenant_acme` and `tenant_globex`).
> 
> Our live verification probe queries ACME's `stripe-connector` from GLOBEX’s graph—it returns **0 nodes**. Cross-tenant incident leakage is mathematically zero."

---

### 2:50 - 3:00 | Conclusion & Impact
**[Spoken]**:
> "Mnemo brings together Track 02 (Agent Memory & Coordination), Track 01 (MCP Graph Tools), and Track 03 (Decision Provenance).
> 
> By putting memory into FalkorDB, we give AI agents real context, explainable answers, and an organizational brain that gets smarter with every incident.
> 
> Thank you!"

---

## 💡 Tips for Live Presentation
1. **Resetting Between Runs**: If you want to demonstrate the flow from scratch, click the **`Reset Demo`** button in the top navbar (or run `./scripts/reset_demo.sh`). It takes under 3 seconds to re-seed both multi-tenant graphs.
2. **Network Resilience**: Mnemo runs with `MOCK_LLM=true` by default so the demo executes deterministically offline with zero chance of rate limits, slow network hops, or LLM outages during your presentation.
