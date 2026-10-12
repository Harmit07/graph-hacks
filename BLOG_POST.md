# How I Gave My AI Agents a Memory They Can Explain, Using FalkorDB

*By Harmit Jetani — Built for "Graph Hacks: Give Your AI Agents Real Context" (WeMakeDevs x FalkorDB)*

---

It is 3:14 AM. An automated pager alert screams:
> *"P0: Checkout latency is spiking across US-East-1. Payment confirmations are delayed."*

In modern engineering teams, this alert triggers a mad scramble. Engineers jump into Slack war rooms, comb through runbooks, search through months-old post-mortems, and try to remember: *Who updated the payment router last week? Didn’t we see this exact timeout back in August? What did Sarah do to fix it?*

Naturally, teams have tried building AI incident response agents to automate this triage. But if you have ever deployed an autonomous agent swarm into an on-call rotation, you quickly run into three fatal walls:

1. **The Vector Chunk Amnesia**: Flat vector similarity search over Markdown runbooks might find a paragraph about "timeouts," but it has zero concept of upstream and downstream service topology. It cannot tell you what breaks if `stripe-connector` dies.
2. **The Fragile In-Memory Blackboard**: When multiple agents (Triage, Investigator, Responder) coordinate, developers typically use in-memory state or message queues. If a process restarts or an agent takes longer than expected, the shared state collapses.
3. **The Unexplainable Hallucination**: When an LLM proposes a remediation command, it cannot cite the verifiable path of evidence that justified the decision.

To solve this, I built **Mnemo**: an autonomous incident response swarm where the entire memory, coordination state, and decision lineage lives natively inside **FalkorDB**.

Here is how I designed it, how the Cypher queries work under the hood, and why graph-native memory is the future of multi-agent systems.

---

## 1. The Human Memory Model: Episodic, Semantic, Procedural

Human engineers do not remember incidents as flat vector embeddings. Cognitive science separates long-term memory into three distinct subsystems:

```
                              ┌───────────────────────────────────┐
                              │    Human Long-Term Memory Model   │
                              └─────────────────┬─────────────────┘
                                                │
             ┌──────────────────────────────────┼──────────────────────────────────┐
             ▼                                  ▼                                  ▼
      [Episodic Memory]                  [Semantic Memory]               [Procedural Memory]
      "What happened in                 "What is currently true          "How do we fix this
      Session 1 at 3 AM?"                about our systems?"               specific outage?"
             │                                  │                                  │
             ▼                                  ▼                                  ▼
      (Episode Nodes)                    (Fact Nodes)                    (Procedure & Steps)
      Tagged by session,                 [:SUPERSEDES] edges,            Scored by historical
      agent, and incident                valid_from / valid_to           win rate
```

In FalkorDB, we mapped this tripartite memory model directly into the graph schema:

### Episodic Memory (`Episode` Nodes)
Every observation, query, and tool output authored by an agent is saved as an `Episode` node linked to the active session and incident:
```cypher
CREATE (ep:Episode {
    id: 'EP-4921',
    session_id: 'session-104',
    summary: 'Investigated checkout latency; traced bottleneck to stripe-connector worker saturation.',
    created_at: '2026-10-12T03:15:00Z'
})
MATCH (i:Incident {id: 'INC-ACME-01'}), (a:Agent {name: 'Investigator Agent'})
CREATE (ep)-[:ABOUT]->(i), (a)-[:AUTHORED]->(ep)
```

### Semantic Memory (`Fact` Nodes with `[:SUPERSEDES]`)
Infrastructure reality changes constantly: connection pools are resized, replicas are added, flags are flipped. If you simply update a database record, you destroy historical auditability. If you keep both records without temporal constraints, the agent hallucinates conflicting facts.

In Mnemo, every `Fact` has `valid_from` and `valid_to` timestamps. When a fact changes, the old fact is **never deleted**; its `valid_to` is stamped, and the new fact points to it with a `[:SUPERSEDES]` relationship:

```cypher
// Mark the outdated fact as expired
MATCH (old_f:Fact {id: 'FACT-101'})
SET old_f.valid_to = '2026-10-12T03:25:00Z'

// Create the updated fact and establish superseding lineage
CREATE (new_f:Fact {
    id: 'FACT-205',
    statement: 'payment-router connection pool scaled to 300 connections with keepalive=30s',
    confidence: 0.95,
    valid_from: '2026-10-12T03:25:00Z',
    valid_to: null,
    source: 'Post-Mortem INC-ACME-01'
})
CREATE (new_f)-[:SUPERSEDES]->(old_f)
```

When agents recall knowledge, they filter for `valid_to IS NULL` for active truths, while preserving full audit history for post-incident audits.

### Procedural Memory (`Procedure` and `Step` Nodes)
Runbooks in Mnemo are not static wiki pages. They are executable graph structures whose steps are linked by `[:NEXT]` edges:
$$\text{Score} = \frac{\text{success\_count}}{\text{success\_count} + \text{failure\_count} + 1}$$

Every time an outage is resolved, the **Historian Agent** updates the win/loss record of the procedure. Better runbooks rise to the top; failed runbooks get deprioritized.

---

## 2. Multi-Agent Coordination via FalkorDB (Zero In-Memory State)

Instead of passing JSON blobs over WebSockets or storing state in agent memory, Mnemo coordinates four agents strictly through graph edges:

1. **Triage Agent**: Ingests the alert, creates the `Incident` node, and creates a `Task` node in FalkorDB.
2. **Investigator Agent**: Receives work when Triage writes `(Task)-[:HANDED_OFF_TO]->(Investigator)`. It calculates blast radius and centrality.
3. **Responder Agent**: Receives work via another handoff edge, evaluates procedural scores, and constructs the remediation plan.
4. **Historian Agent**: After the engineer verifies the fix, Historian consolidates memory, supersedes outdated facts, increments procedure scores, and records the post-mortem.

If any worker crashes or restarts, state is completely preserved in FalkorDB.

---

## 3. The Cypher Queries Powering Agent Actions

### Finding the Blast Radius (Variable-Length Path Traversal)
When `stripe-connector` fails, what breaks? An agent executes this variable-length Cypher query:

```cypher
MATCH path = (root:Service {name: 'stripe-connector'})<-[:DEPENDS_ON*1..3]-(upstream:Service)
RETURN upstream.name AS impacted_service, 
       upstream.tier AS tier, 
       length(path) AS distance,
       [n in nodes(path) | n.name] AS dependency_chain
ORDER BY distance ASC, tier ASC
```
Within milliseconds, FalkorDB returns the exact blast radius: `payment-router` (distance 1) and `checkout-service` (distance 2).

### Who Actually Knows How to Fix This?
A naive database query looks for "team owner." But in reality, the person who fixed the last three 3 AM outages knows far more than an assigned owner who changed teams six months ago:

```cypher
MATCH (s:Service {name: 'stripe-connector'})
OPTIONAL MATCH (p1:Person)-[w:WORKED_ON]->(inc:Incident)-[:AFFECTED]->(s)
OPTIONAL MATCH (t:Team)-[:OWNS]->(s), (p2:Person)-[:MEMBER_OF]->(t)
RETURN coalesce(p1.name, p2.name) AS expert,
       count(w) AS past_incidents_resolved,
       t.name AS owning_team,
       t.slack_channel AS escalation_channel
ORDER BY past_incidents_resolved DESC
```

### Retrieving the Highest-Scoring Remediation Runbook
```cypher
MATCH (pr:Procedure)
WHERE pr.incident_type = 'payment_timeout' OR toLower(pr.name) CONTAINS 'payment'
OPTIONAL MATCH (pr)-[:FIRST_STEP]->(s1:Step)
OPTIONAL MATCH (s1)-[:NEXT*]->(sn:Step)
RETURN pr.id, pr.name, 
       (toFloat(pr.success_count) / (pr.success_count + pr.failure_count + 1)) AS win_rate,
       s1.action, collect(sn.action) AS remaining_steps
ORDER BY win_rate DESC LIMIT 1
```

---

## 4. The Magic Moment: Session 2 Pure Graph Recall

To test whether the memory actually worked, I designed a strict two-session evaluation:

1. **Session 1**: Alert fires -> Agents diagnose -> Fix applied (`PROC-PAY-01`) -> Historian updates FalkorDB.
2. **Session 2**: Brand new session ID. **Zero chat context passed in the prompt.** A similar alert arrives: *"payment confirmations delayed and checkout timing out."*

The result was stunning. Without a single word of previous conversation in its context window, the agent immediately responded:

> *"Recalled past incident **INC-ACME-01** (October 2026) involving payment router TCP pool exhaustion. Subject matter expert **Lucas Silva** previously resolved this. Recommending verified runbook **PROC-PAY-01** (current win rate: 92.9%), which previously resolved this outage."*

Every detail was retrieved through graph traversal over `Episode`, `Incident`, and `Fact` nodes.

---

## 5. Measured Performance & Multi-Tenancy

FalkorDB’s multi-graph architecture allowed us to partition tenants into isolated graphs (`tenant_acme` and `tenant_globex`). 

To verify real-world enterprise viability, we ran an automated concurrency benchmark with 20 parallel agent workers across both tenants. Measured results on local Docker:

| Metric | Measured Value |
|---|---|
| **Concurrent Workers** | 8 parallel workers |
| **Total Graph Requests** | 20 agent investigations |
| **Throughput** | **10.19 req / sec** |
| **Median Latency (p50)** | **60.07 ms** |
| **95th Percentile (p95)** | **1958.33 ms** |
| **Cross-Tenant Data Leakage** | **0.00% (Strictly 0 nodes returned)** |

---

## 6. Key Takeaways

1. **Agents need graphs, not just vectors**: Vector search tells an agent *what sounds similar*. A graph tells an agent *what is connected, who owns it, and what caused it*.
2. **Never delete old facts**: In autonomous systems, auditability is everything. The `[:SUPERSEDES]` pattern gives agents current knowledge while preserving forensic provenance.
3. **FalkorDB is built for agents**: Low-latency Cypher queries, multi-graph tenant isolation, built-in vector search, and graph algorithms (`algo.pageRank`, `algo.bfs`) make FalkorDB the ideal memory substrate for AI agents.

The entire project is open-source, fully reproducible with Docker, and includes a mock LLM mode for instant testing:

👉 **GitHub**: [github.com/harmitjetani/graph-hacks](https://github.com/harmitjetani/graph-hacks)
