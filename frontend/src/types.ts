export interface GraphNode {
  data: {
    id: string;
    label: string;
    name: string;
    properties: Record<string, any>;
  };
}

export interface GraphEdge {
  data: {
    id: string;
    source: string;
    target: string;
    label: string;
    properties?: Record<string, any>;
  };
}

export interface GraphData {
  tenant_id: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: {
    total_nodes: number;
    total_edges: number;
  };
}

export interface AgentStepEvent {
  event_id: string;
  tenant_id: string;
  session_id: string;
  incident_id?: string;
  agent_name: string;
  agent_role: 'triage' | 'investigator' | 'responder' | 'historian' | string;
  step_type: 'thinking' | 'tool_call' | 'tool_result' | 'handoff' | 'final_answer' | 'memory_update' | 'error';
  message: string;
  tool_name?: string;
  tool_args?: Record<string, any>;
  tool_result?: {
    tool_name: string;
    summary: string;
    data: any;
    cypher: string;
    nodes_visited: Array<{ id: string; label: string; [key: string]: any }>;
    edges_visited: Array<{ source: string; target: string; type: string }>;
    documents_cited?: Array<{ id: string; title: string; url?: string }>;
    duration_ms?: number;
  };
  timestamp: string;
}

export interface MemoryData {
  tenant_id: string;
  episodic: {
    count: number;
    items: Array<{
      id: string;
      session_id: string;
      agent: string;
      content: string;
      timestamp: string;
      target: string;
    }>;
  };
  semantic: {
    count: number;
    active_count: number;
    items: Array<{
      id: string;
      statement: string;
      confidence: number;
      valid_from: string;
      valid_to: string | null;
      is_active: boolean;
      source: string;
      entity: string;
      supersedes_fact_id: string | null;
    }>;
  };
  procedural: {
    count: number;
    items: Array<{
      id: string;
      name: string;
      incident_type: string;
      success_count: number;
      failure_count: number;
      success_rate: string;
      first_step: string;
    }>;
  };
}

export interface TaskItem {
  id: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  initial_agent: string;
  current_agent: string;
  handed_off_from?: string;
  handoff_reason?: string;
  handoff_timestamp?: string;
}

export interface IsolationReport {
  isolation_verified: boolean;
  falkordb_keyspace_strategy: string;
  acme_graph: string;
  globex_graph: string;
  proofs: Array<{
    test: string;
    result: string;
    passed: boolean;
  }>;
  verdict: string;
}

export interface BenchmarkResult {
  timestamp: string;
  total_requests: number;
  concurrency: number;
  total_time_seconds: number;
  throughput_req_per_sec: number;
  latency_ms: {
    p50: number;
    p90: number;
    p95: number;
    p99: number;
    min: number;
    max: number;
    avg: number;
  };
  tenants_tested: string[];
  database: string;
  hardware: string;
}
