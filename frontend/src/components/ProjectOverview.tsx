import React, { useState } from 'react';
import { 
  PlayScenarioIcon, 
  RotateIcon, 
  LockIcon, 
  GaugeIcon, 
  WebhookIcon, 
  ShieldIcon, 
  ChevronRightIcon,
  CheckIcon,
  SearchIcon,
  ArrowRightIcon
} from './LinearIcons';

interface ProjectOverviewProps {
  onGoToConsole: (autoSimulate?: boolean, isSession2?: boolean) => void;
  onOpenIsolation: () => void;
  onOpenBenchmark: () => void;
  onOpenIntegrations: () => void;
  onOpenCommandPalette: () => void;
  currentTenant: string;
}

export const ProjectOverview: React.FC<ProjectOverviewProps> = ({
  onGoToConsole,
  onOpenIsolation,
  onOpenBenchmark,
  onOpenIntegrations,
  onOpenCommandPalette,
  currentTenant,
}) => {
  // Interactive preview state for the 4-agent swarm pipeline
  const [activeStage, setActiveStage] = useState<0 | 1 | 2 | 3>(0);

  const swarmStages = [
    {
      agent: 'Triage Agent',
      badge: 'Step 1: Alert Ingestion',
      title: 'Alert Entity Extraction & Graph Linking',
      tool: 'falkordb.search_entities("PaymentRouter")',
      cypher: 'MATCH (s:Service {id: "PaymentRouter"}) RETURN s.name, s.tier, s.status',
      output: 'Identified root node PaymentRouter (Tier-1 Service) in tenant_acme keyspace with high latency (8500ms).',
      status: 'Target Root: PaymentRouter'
    },
    {
      agent: 'Investigator Agent',
      badge: 'Step 2: Topology Traversal',
      title: 'Deterministic Blast Radius Isolation',
      tool: 'falkordb.blast_radius("PaymentRouter")',
      cypher: 'MATCH (s:Service {id: "PaymentRouter"})-[r:DEPENDS_ON*1..2]->(downstream) RETURN downstream.id, type(r)',
      output: 'Identified 3 impacted downstream nodes: CheckoutService (504 Timeout), StripeConnector (Thread Starvation), OrderRouter (Queue Backup).',
      status: 'Blast Radius: 3 Services'
    },
    {
      agent: 'Memory Agent',
      badge: 'Step 3: Day-2 Graph Recall',
      title: 'Procedural Runbook Memory Retrieval',
      tool: 'falkordb.recall_past_incidents("PaymentRouter", "threadpool")',
      cypher: 'MATCH (s:Service)-[r:RESOLVED_BY]->(p:Procedure) WHERE s.id = "PaymentRouter" RETURN p.id, p.win_rate ORDER BY p.win_rate DESC',
      output: 'Retrieved verified runbook PROC-PAY-01 (Score: 0.96) previously executed by Alex Chen (Staff SRE). Zero hallucination.',
      status: 'Matched Runbook: PROC-PAY-01'
    },
    {
      agent: 'Remediation Agent',
      badge: 'Step 4: Verified Execution',
      title: 'Autonomous Runbook Application & Post-Mortem',
      tool: 'falkordb.execute_runbook("PROC-PAY-01")',
      cypher: 'CREATE (i:Incident {id: "INC-4821", status: "RESOLVED"})-[:ABOUT]->(s:Service {id: "PaymentRouter"})',
      output: 'Thread pool drained. Inbound webhook rate limiter applied. Latency dropped from 8500ms to 45ms. Post-mortem exported.',
      status: 'Status: 100% Resolved'
    }
  ];

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 py-8 lg:py-12 space-y-16 sm:space-y-24 text-[#f7f8f8]">
      
      {/* ------------------------------------------------------------- */}
      {/* 1. HERO SECTION (Linear Style: Sober, Punchy, Focused) */}
      {/* ------------------------------------------------------------- */}
      <section className="text-center max-w-4xl mx-auto space-y-6 pt-4">
        {/* Subtle Announcement Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121316] border border-white/[0.08] text-xs font-mono text-[#8a8f98] shadow-sm hover:border-white/[0.15] transition">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3F9C96] animate-pulse" />
          <span className="text-[#d0d6e0]">FalkorDB Graph Hacks 2026</span>
          <span className="text-[#62666d]">/</span>
          <span className="text-[#3F9C96]">Multi-Tenant Knowledge Swarm</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
          The on-call AI swarm that remembers how your systems break.
        </h1>

        {/* Hero Subtitle */}
        <p className="text-base sm:text-lg text-[#8a8f98] max-w-2xl mx-auto leading-relaxed">
          When an outage strikes, Mnemo investigates production alerts, traces blast radius across FalkorDB knowledge graphs, and applies verified runbooks from past incidents—in seconds. 100% explainable. Zero hallucinations.
        </p>

        {/* Primary Call to Action Group */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onGoToConsole(false)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold linear-btn-primary shadow-lg cursor-pointer active:scale-[0.98] transition"
          >
            <span>Launch Live Swarm Console</span>
            <ArrowRightIcon size={14} />
          </button>

          <button
            onClick={() => onGoToConsole(true, false)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium linear-btn-secondary hover:text-white cursor-pointer active:scale-[0.98] transition"
          >
            <PlayScenarioIcon size={12} className="fill-[#3F9C96]" />
            <span>Simulate Outage: Stripe Webhook</span>
          </button>

          <button
            onClick={() => onGoToConsole(true, true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium linear-btn-secondary text-[#8a8f98] hover:text-[#d0d6e0] cursor-pointer active:scale-[0.98] transition"
          >
            <RotateIcon size={12} className="text-[#6ec4be]" />
            <span>Verify Day-2 Memory Recall</span>
          </button>
        </div>

        {/* Quick Spec Metrics Bar */}
        <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-xs font-mono">
          <div className="p-2.5 bg-[#101114] border border-white/[0.06] rounded-lg">
            <div className="text-[10px] text-[#62666d] uppercase">Graph Traversal</div>
            <div className="text-[#3F9C96] font-semibold text-sm mt-0.5">11.8 ms</div>
          </div>
          <div className="p-2.5 bg-[#101114] border border-white/[0.06] rounded-lg">
            <div className="text-[10px] text-[#62666d] uppercase">Multi-Tenant Isolation</div>
            <div className="text-emerald-400 font-semibold text-sm mt-0.5">100% Key Separated</div>
          </div>
          <div className="p-2.5 bg-[#101114] border border-white/[0.06] rounded-lg">
            <div className="text-[10px] text-[#62666d] uppercase">Explainability</div>
            <div className="text-white font-semibold text-sm mt-0.5">Pure Cypher Provenance</div>
          </div>
          <div className="p-2.5 bg-[#101114] border border-white/[0.06] rounded-lg">
            <div className="text-[10px] text-[#62666d] uppercase">Day-2 Memory</div>
            <div className="text-[#6ec4be] font-semibold text-sm mt-0.5">[:RESOLVED_BY] Graph</div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 2. INTERACTIVE PRODUCT SHOWCASE (What it is & How it Works) */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#3F9C96]">
            Interactive Swarm Architecture
          </h2>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            How Mnemo resolves an outage in 4 explainable steps
          </p>
          <p className="text-xs text-[#8a8f98]">
            Click each stage below to inspect the real FalkorDB Cypher queries and agent decisions.
          </p>
        </div>

        {/* Linear Application Frame */}
        <div className="linear-surface-elevated rounded-2xl border border-white/10 shadow-2xl overflow-hidden max-w-5xl mx-auto">
          {/* Top Window Chrome */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              <span className="ml-2 text-xs font-mono text-[#8a8f98]">
                mnemo://incident-console/tenant_{currentTenant}/INC-4821
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20">
                P1 Critical
              </span>
              <button 
                onClick={() => onGoToConsole(true, false)}
                className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold linear-btn-primary cursor-pointer"
              >
                <span>Run Live in Console</span>
                <ChevronRightIcon size={10} />
              </button>
            </div>
          </div>

          {/* Incoming Alert Banner */}
          <div className="p-3.5 bg-[#0a0b0e] border-b border-white/[0.06] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-[#d0d6e0] shrink-0">
                INBOUND ALERT
              </span>
              <span className="font-mono text-[#f7f8f8] truncate">
                PaymentRouter high latency alert: stripe webhook retries saturating payment router connection pool
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#3F9C96] shrink-0">
              FalkorDB: 11.8ms
            </span>
          </div>

          {/* 4 Pipeline Step Selectors */}
          <div className="grid grid-cols-2 md:grid-cols-4 border-b border-white/[0.08] bg-[#0c0d10]">
            {swarmStages.map((st, i) => (
              <button
                key={i}
                onClick={() => setActiveStage(i as any)}
                className={`p-3 text-left transition cursor-pointer border-r last:border-r-0 border-white/[0.06] ${
                  activeStage === i 
                    ? 'bg-white/[0.06] text-white border-b-2 border-b-[#3F9C96]' 
                    : 'text-[#8a8f98] hover:bg-white/[0.02] hover:text-[#d0d6e0]'
                }`}
              >
                <div className="text-[10px] font-mono text-[#3F9C96]">{st.badge}</div>
                <div className="text-xs font-semibold truncate mt-0.5">{st.agent}</div>
                <div className="text-[10px] text-[#62666d] truncate">{st.status}</div>
              </button>
            ))}
          </div>

          {/* Active Stage Inspection Body */}
          <div className="p-5 sm:p-6 bg-[#101114] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {swarmStages[activeStage].title}
                </h3>
                <p className="text-xs text-[#8a8f98] mt-0.5">
                  Executed by <span className="text-[#3F9C96] font-medium">{swarmStages[activeStage].agent}</span> against tenant_{currentTenant}
                </p>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Deterministic
              </span>
            </div>

            {/* Cypher Query Box */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-[#8a8f98] flex items-center justify-between">
                <span>FALKORDB CYPHER QUERY</span>
                <span className="text-[10px] text-[#62666d]">{swarmStages[activeStage].tool}</span>
              </div>
              <div className="p-3 bg-[#08090a] border border-white/[0.08] rounded-xl font-mono text-xs text-[#6ec4be] overflow-x-auto leading-relaxed">
                {swarmStages[activeStage].cypher}
              </div>
            </div>

            {/* Stage Output & Action */}
            <div className="p-3.5 bg-[#14161b] border border-white/[0.06] rounded-xl space-y-1 text-xs">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <CheckIcon size={12} className="text-[#3F9C96]" />
                <span>Agent Decision & Grounding</span>
              </div>
              <p className="text-[#d0d6e0] leading-relaxed">
                {swarmStages[activeStage].output}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 3. PROBLEM VS SOLUTION (Why Vector RAG Fails & Graphs Win) */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#3F9C96]">
            The Technical Differentiation
          </h2>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Why Knowledge Graphs beat Vector RAG for on-call SRE
          </p>
          <p className="text-xs text-[#8a8f98]">
            Vector embeddings lose causality. FalkorDB graph relationships retain physical system topology.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl mx-auto">
          {/* Traditional Vector RAG Card */}
          <div className="linear-surface rounded-xl p-5 sm:p-6 border border-rose-500/20 bg-rose-950/10 space-y-4">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <h3>Traditional Vector RAG / Chatbots</h3>
            </div>
            <p className="text-xs text-[#8a8f98]">
              Standard LLMs attempting to solve production outages with semantic vector search.
            </p>
            <ul className="space-y-2.5 text-xs text-[#d0d6e0]">
              <li className="flex items-start gap-2">
                <span className="text-rose-400 shrink-0 font-bold">✕</span>
                <span><strong>Loses directional causality:</strong> Embeddings cannot represent strict upstream/downstream dependency cascades.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 shrink-0 font-bold">✕</span>
                <span><strong>Hallucinated commands:</strong> Chatbots invent non-existent shell flags, wrong service names, and dangerous SQL drops.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 shrink-0 font-bold">✕</span>
                <span><strong>Zero Day-2 memory:</strong> Every single outage starts with an empty context window. Prior SRE resolutions are forgotten.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rose-400 shrink-0 font-bold">✕</span>
                <span><strong>High latency:</strong> Vector cosine search across thousands of log embeddings takes 250ms–800ms.</span>
              </li>
            </ul>
          </div>

          {/* Mnemo on FalkorDB Card */}
          <div className="linear-surface rounded-xl p-5 sm:p-6 border border-[#3F9C96]/30 bg-[#3F9C96]/5 space-y-4">
            <div className="flex items-center gap-2 text-[#3F9C96] font-semibold text-sm">
              <span className="w-2 h-2 rounded-full bg-[#3F9C96]" />
              <h3>Mnemo on FalkorDB Knowledge Graphs</h3>
            </div>
            <p className="text-xs text-[#8a8f98]">
              Autonomous graph agent swarm running deterministic Cypher traversals.
            </p>
            <ul className="space-y-2.5 text-xs text-[#d0d6e0]">
              <li className="flex items-start gap-2">
                <CheckIcon size={14} className="text-[#3F9C96] shrink-0 mt-0.5" />
                <span><strong>100% Deterministic Blast Radius:</strong> Follows verified <code className="text-[#6ec4be]">[:DEPENDS_ON]</code> and <code className="text-[#6ec4be]">[:CALLS]</code> graph edges.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon size={14} className="text-[#3F9C96] shrink-0 mt-0.5" />
                <span><strong>Verified Procedural Runbooks:</strong> Actions are grounded in proven runbooks scored by historical win rates.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon size={14} className="text-[#3F9C96] shrink-0 mt-0.5" />
                <span><strong>Permanent Day-2 Graph Memory:</strong> Every resolved incident creates <code className="text-[#6ec4be]">[:RESOLVED_BY]</code> relationships for instant recall.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckIcon size={14} className="text-[#3F9C96] shrink-0 mt-0.5" />
                <span><strong>Ultra-low Latency:</strong> FalkorDB C-core Redis architecture executes multi-hop graph queries in under 15ms.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 4. THREE CORE PILLARS (Bento Grid) */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#3F9C96]">
            Core Capabilities
          </h2>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Architected for enterprise production systems
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
          {/* Pillar 1: Multi-Tenancy */}
          <div className="linear-surface rounded-xl p-5 border border-white/[0.08] hover:border-white/[0.15] transition flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#6ec4be]">
                <LockIcon size={16} />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Multi-Tenant Keyspace Isolation
              </h3>
              <p className="text-xs text-[#8a8f98] leading-relaxed">
                Enterprise customers run in physically distinct FalkorDB graphs (<code className="text-white">tenant_acme</code> vs <code className="text-white">tenant_globex</code>). Strict keyspace boundaries prevent cross-tenant data contamination.
              </p>
            </div>
            <button
              onClick={onOpenIsolation}
              className="flex items-center gap-1.5 text-xs text-[#3F9C96] hover:text-[#59b8b2] font-medium pt-2 cursor-pointer"
            >
              <span>Verify Keyspace Isolation</span>
              <ChevronRightIcon size={10} />
            </button>
          </div>

          {/* Pillar 2: Day-2 Graph Memory */}
          <div className="linear-surface rounded-xl p-5 border border-white/[0.08] hover:border-white/[0.15] transition flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[#3F9C96]">
                <RotateIcon size={16} />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Compounding Day-2 Memory
              </h3>
              <p className="text-xs text-[#8a8f98] leading-relaxed">
                When SREs resolve an outage, Mnemo saves the fix into FalkorDB. If a new session encounters the same failure mode, the swarm recalls the runbook in <code className="text-white">&lt;50ms</code> without re-investigating.
              </p>
            </div>
            <button
              onClick={() => onGoToConsole(true, true)}
              className="flex items-center gap-1.5 text-xs text-[#3F9C96] hover:text-[#59b8b2] font-medium pt-2 cursor-pointer"
            >
              <span>Test Zero-Context Recall</span>
              <ChevronRightIcon size={10} />
            </button>
          </div>

          {/* Pillar 3: High Throughput Benchmarking */}
          <div className="linear-surface rounded-xl p-5 border border-white/[0.08] hover:border-white/[0.15] transition flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-amber-400">
                <GaugeIcon size={16} />
              </div>
              <h3 className="text-sm font-semibold text-white">
                Sub-Millisecond Concurrency
              </h3>
              <p className="text-xs text-[#8a8f98] leading-relaxed">
                Built on FalkorDB's C-engine and GraphBLAS linear algebra. Handles parallel multi-tenant swarm queries with p50 latencies under 60ms and zero concurrency lock contention.
              </p>
            </div>
            <button
              onClick={onOpenBenchmark}
              className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-medium pt-2 cursor-pointer"
            >
              <span>Run Concurrency Benchmark</span>
              <ChevronRightIcon size={10} />
            </button>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 5. TOOLING & INTEGRATIONS (Webhooks, ⌘K, Post-Mortems) */}
      {/* ------------------------------------------------------------- */}
      <section className="linear-surface rounded-2xl p-6 sm:p-8 border border-white/[0.08] max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
          <div>
            <h3 className="text-base font-semibold text-white">
              Built for Modern SRE Workflows
            </h3>
            <p className="text-xs text-[#8a8f98] mt-0.5">
              Integrates directly with your existing monitoring stack and incident management tools.
            </p>
          </div>
          <button
            onClick={onOpenIntegrations}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary self-start sm:self-auto cursor-pointer"
          >
            <WebhookIcon size={12} />
            <span>Configure Live Webhooks</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-[#0a0b0e] border border-white/[0.06] rounded-xl space-y-2">
            <div className="flex items-center gap-2 font-semibold text-white">
              <WebhookIcon size={14} className="text-[#3F9C96]" />
              <span>Inbound Alert Webhooks</span>
            </div>
            <p className="text-[#8a8f98] leading-relaxed">
              Native endpoint (<code className="text-[#6ec4be]">POST /api/webhooks/alert</code>) connects PagerDuty, Datadog Monitors, and Slack channels directly into the swarm.
            </p>
          </div>

          <div className="p-4 bg-[#0a0b0e] border border-white/[0.06] rounded-xl space-y-2">
            <div className="flex items-center gap-2 font-semibold text-white">
              <ShieldIcon size={14} className="text-[#6ec4be]" />
              <span>Automated Post-Mortems</span>
            </div>
            <p className="text-[#8a8f98] leading-relaxed">
              Export comprehensive markdown incident reports containing root cause analysis, blast radius diagrams, and executed runbooks for Jira and Notion.
            </p>
          </div>

          <div 
            onClick={onOpenCommandPalette}
            className="p-4 bg-[#0a0b0e] border border-white/[0.06] hover:border-white/[0.14] rounded-xl space-y-2 cursor-pointer transition"
          >
            <div className="flex items-center justify-between font-semibold text-white">
              <div className="flex items-center gap-2">
                <SearchIcon size={14} className="text-amber-400" />
                <span>Linear Command Palette</span>
              </div>
              <kbd className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.08] text-[#8a8f98]">⌘K</kbd>
            </div>
            <p className="text-[#8a8f98] leading-relaxed">
              Keyboard-first navigation lets on-call engineers simulate outages, jump to graph nodes, and verify tenant isolation in milliseconds.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 6. BOTTOM CTA (Clean Linear Banner) */}
      {/* ------------------------------------------------------------- */}
      <section className="text-center max-w-3xl mx-auto space-y-5 pb-8">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Ready to experience autonomous incident response?
        </h2>
        <p className="text-xs sm:text-sm text-[#8a8f98]">
          Explore the interactive live swarm console with graph visualization, real-time agent execution traces, and Day-2 FalkorDB memory.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onGoToConsole(false)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold linear-btn-primary shadow-lg cursor-pointer active:scale-[0.98] transition"
          >
            <span>Open Live Swarm Console</span>
            <ArrowRightIcon size={14} />
          </button>
          <button
            onClick={() => onGoToConsole(true, false)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium linear-btn-secondary hover:text-white cursor-pointer active:scale-[0.98] transition"
          >
            <PlayScenarioIcon size={12} className="fill-[#3F9C96]" />
            <span>Simulate Outage</span>
          </button>
        </div>
      </section>

    </div>
  );
};
