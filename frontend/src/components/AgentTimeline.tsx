import React, { useEffect, useRef, useState } from 'react';
import { Bot, Terminal, ChevronDown, ChevronRight, Activity, Database } from 'lucide-react';
import type { AgentStepEvent } from '../types';

interface AgentTimelineProps {
  steps: AgentStepEvent[];
  isStreaming: boolean;
  onHighlightEntities?: (nodeIds: string[], edgeIds: string[]) => void;
}

const AGENT_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  TriageAgent: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  InvestigatorAgent: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
  ResponderAgent: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  HistorianAgent: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
};

export const AgentTimeline: React.FC<AgentTimelineProps> = ({
  steps,
  isStreaming,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps]);

  const toggleExpand = (id: string) => {
    setExpandedEvents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-slate-200">Agent Activity Stream</h3>
        </div>
        {isStreaming && (
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded-full border border-cyan-800/50">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Coordinating in FalkorDB...
          </div>
        )}
      </div>

      {/* Stream List */}
      <div ref={scrollRef} className="flex-1 p-4 space-y-3.5 overflow-y-auto">
        {steps.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs text-center p-6 space-y-2">
            <Bot className="w-8 h-8 text-slate-600 mb-1" />
            <p>No active incident investigation.</p>
            <p className="text-slate-600">Trigger an incident from the preset controls to watch the on-call agent team coordinate live through the graph.</p>
          </div>
        )}

        {steps.map((step) => {
          const colors = AGENT_COLORS[step.agent_name] || {
            bg: 'bg-slate-800',
            text: 'text-slate-300',
            border: 'border-slate-700',
          };
          const isExpanded = !!expandedEvents[step.event_id];
          const hasCypher = !!step.tool_result?.cypher;

          return (
            <div
              key={step.event_id}
              className={`p-3 rounded-xl border text-xs transition-all ${colors.bg} ${colors.border} hover:border-slate-600/60`}
            >
              {/* Agent Title & Step Type */}
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${colors.text} bg-slate-900/80 border ${colors.border}`}>
                    {step.agent_name}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">
                    {step.step_type === 'tool_call' && '⚡ Executing Tool'}
                    {step.step_type === 'tool_result' && '✓ Tool Completed'}
                    {step.step_type === 'handoff' && '➜ Graph State Handoff'}
                    {step.step_type === 'thinking' && '💭 Reasoning'}
                    {step.step_type === 'memory_update' && '🧠 Memory Consolidated'}
                    {step.step_type === 'final_answer' && '🎯 Diagnosis Ready'}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-500">{step.timestamp.slice(11, 19)}</span>
              </div>

              {/* Message */}
              <p className="text-slate-200 text-xs leading-relaxed whitespace-pre-wrap">{step.message}</p>

              {/* Tool Execution Details */}
              {step.tool_name && (
                <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-cyan-400 font-mono">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>{step.tool_name}()</span>
                  </div>
                  {step.tool_result?.duration_ms !== undefined && (
                    <span className="text-slate-500 font-mono">{step.tool_result.duration_ms} ms</span>
                  )}
                </div>
              )}

              {/* Cypher inspection accordion */}
              {hasCypher && (
                <div className="mt-2">
                  <button
                    onClick={() => toggleExpand(step.event_id)}
                    className="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition"
                  >
                    {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    <span>Inspect FalkorDB Cypher & Traversed Nodes</span>
                  </button>

                  {isExpanded && (
                    <div className="mt-2 space-y-2 bg-slate-950/90 rounded-lg p-2.5 border border-slate-800">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-mono tracking-wider mb-1 flex items-center gap-1">
                          <Database className="w-3 h-3 text-cyan-400" /> OpenCypher Executed on FalkorDB:
                        </div>
                        <pre className="text-[11px] font-mono text-cyan-300 bg-slate-900 p-2 rounded overflow-x-auto whitespace-pre-wrap">
                          {step.tool_result?.cypher}
                        </pre>
                      </div>

                      {/* Visited nodes list */}
                      {step.tool_result?.nodes_visited && step.tool_result.nodes_visited.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-800/70">
                          <div className="text-[10px] text-slate-500 uppercase font-mono mb-1">
                            Graph Entities Visited ({step.tool_result.nodes_visited.length}):
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {step.tool_result.nodes_visited.map((n, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700"
                              >
                                {n.label || 'Node'}: {n.id || n.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
