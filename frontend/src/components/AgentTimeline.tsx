import React, { useEffect, useRef, useState } from 'react';
import { Bot, Terminal, ChevronDown, ChevronRight, Activity, Database } from 'lucide-react';
import type { AgentStepEvent } from '../types';

interface AgentTimelineProps {
  steps: AgentStepEvent[];
  isStreaming: boolean;
  onHighlightEntities?: (nodeIds: string[], edgeIds: string[]) => void;
}

const AGENT_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  TriageAgent: { bg: 'bg-[#4ea8de]/10', text: 'text-[#4ea8de]', border: 'border-[#4ea8de]/20' },
  InvestigatorAgent: { bg: 'bg-[#5e6ad2]/10', text: 'text-[#8b95e8]', border: 'border-[#5e6ad2]/25' },
  ResponderAgent: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  HistorianAgent: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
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
    <div className="flex flex-col h-full linear-surface rounded-xl overflow-hidden">
      {/* Linear Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#5e6ad2]" />
          <h3 className="text-xs font-semibold text-[#f7f8f8] tracking-tight">Agent Activity Feed</h3>
        </div>
        {isStreaming && (
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#8b95e8] bg-[#5e6ad2]/10 px-2.5 py-0.5 rounded-full border border-[#5e6ad2]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2] animate-ping" />
            <span>Coordinating in FalkorDB...</span>
          </div>
        )}
      </div>

      {/* Stream List */}
      <div ref={scrollRef} className="flex-1 p-3.5 space-y-2.5 overflow-y-auto">
        {steps.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-[#8a8f98] text-xs text-center p-6 space-y-2">
            <Bot className="w-8 h-8 text-[#62666d] mb-1 opacity-50" />
            <p className="font-medium text-[#d0d6e0]">No active incident stream</p>
            <p className="text-[#8a8f98] text-[11px] max-w-xs leading-relaxed">
              Trigger Session 1 from the controls to observe agents coordinating in real time via FalkorDB graph state.
            </p>
          </div>
        )}

        {steps.map((step) => {
          const colors = AGENT_COLORS[step.agent_name] || {
            bg: 'bg-white/[0.02]',
            text: 'text-[#d0d6e0]',
            border: 'border-white/[0.06]',
          };
          const isExpanded = !!expandedEvents[step.event_id];
          const hasCypher = !!step.tool_result?.cypher;

          return (
            <div
              key={step.event_id}
              className={`p-3 rounded-lg border text-xs transition-all ${colors.bg} ${colors.border} hover:border-white/[0.12]`}
            >
              {/* Agent Title & Step Type */}
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded font-mono font-medium text-[10px] ${colors.text} bg-[#08090a] border ${colors.border}`}>
                    {step.agent_name}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#62666d]">
                    {step.step_type}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#62666d]">
                  {step.timestamp.slice(11, 19)}
                </span>
              </div>

              {/* Message */}
              <p className="text-[#d0d6e0] leading-snug">{step.message}</p>

              {/* Tool Execution Details */}
              {step.tool_name && (
                <div className="mt-2 p-2 bg-[#08090a] rounded border border-white/[0.04] space-y-1 text-[11px] font-mono">
                  <div className="flex items-center justify-between text-[#8a8f98]">
                    <div className="flex items-center gap-1.5">
                      <Terminal className="w-3 h-3 text-[#5e6ad2]" />
                      <span className="text-[#8b95e8] font-medium">{step.tool_name}</span>
                    </div>
                    {step.tool_result?.duration_ms && (
                      <span className="text-[#62666d]">{step.tool_result.duration_ms}ms</span>
                    )}
                  </div>

                  {step.tool_args && Object.keys(step.tool_args).length > 0 && (
                    <div className="text-[#62666d] text-[10px] truncate">
                      args: {JSON.stringify(step.tool_args)}
                    </div>
                  )}
                </div>
              )}

              {/* Collapsible Cypher Query */}
              {hasCypher && (
                <div className="mt-1.5">
                  <button
                    onClick={() => toggleExpand(step.event_id)}
                    className="flex items-center gap-1 text-[10px] font-mono text-[#8a8f98] hover:text-[#f7f8f8] transition cursor-pointer"
                  >
                    {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    <Database className="w-3 h-3 text-[#5e6ad2]" />
                    <span>{isExpanded ? 'Hide Cypher Trace' : 'View Executed Cypher'}</span>
                  </button>

                  {isExpanded && (
                    <div className="mt-1.5 p-2 bg-[#050608] border border-white/[0.06] rounded font-mono text-[10px] text-[#8b95e8] overflow-x-auto whitespace-pre-wrap">
                      {step.tool_result?.cypher}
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
