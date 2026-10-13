import React, { useEffect, useRef, useState } from 'react';
import { 
  LinearAgentAvatar, 
  TerminalIcon, 
  ChevronDownIcon, 
  ChevronRightIcon, 
  DatabaseIcon, 
  ClockIcon,
  LayersIcon
} from './LinearIcons';
import type { AgentStepEvent } from '../types';

interface AgentTimelineProps {
  steps: AgentStepEvent[];
  isStreaming: boolean;
  onHighlightEntities?: (nodeIds: string[], edgeIds: string[]) => void;
}

const AGENT_DISPLAY_NAMES: Record<string, string> = {
  TriageAgent: 'Triage Lead',
  InvestigatorAgent: 'Graph Investigator',
  ResponderAgent: 'Remediation Responder',
  HistorianAgent: 'Memory Historian',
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
      {/* Linear Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <LayersIcon size={14} className="text-[#6ec4be]" />
          <h3 className="text-xs font-semibold text-[#f7f8f8] tracking-tight">Swarm Execution Log</h3>
        </div>
        {isStreaming && (
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#6ec4be] bg-[#3F9C96]/10 px-2.5 py-0.5 rounded-full border border-[#3F9C96]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3F9C96] animate-pulse" />
            <span>Traversing FalkorDB Graph...</span>
          </div>
        )}
      </div>

      {/* Stream List */}
      <div ref={scrollRef} className="flex-1 p-3.5 space-y-2.5 overflow-y-auto">
        {steps.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-[#8a8f98] text-xs text-center p-6 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-[#62666d] mb-1">
              <TerminalIcon size={18} />
            </div>
            <p className="font-medium text-[#d0d6e0]">No active incident stream</p>
            <p className="text-[#8a8f98] text-[11px] max-w-xs leading-relaxed">
              Dispatch an alert above to observe autonomous swarm agents traversing knowledge graphs and coordinating tasks.
            </p>
          </div>
        )}

        {steps.map((step) => {
          const isExpanded = !!expandedEvents[step.event_id];
          const hasCypher = !!step.tool_result?.cypher;
          const roleTitle = AGENT_DISPLAY_NAMES[step.agent_name] || step.agent_name;

          return (
            <div
              key={step.event_id}
              className="p-3 rounded-lg border text-xs transition-all bg-[#121316] border-white/[0.07] hover:border-white/[0.14]"
            >
              {/* Agent Identity & Step Type */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <LinearAgentAvatar name={step.agent_name} size={18} />
                  <span className="font-medium text-xs text-[#f7f8f8]">
                    {roleTitle}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#62666d] bg-white/[0.03] px-1.5 py-0.5 rounded border border-white/[0.04]">
                    {step.step_type}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-mono text-[#62666d]">
                  <ClockIcon size={10} />
                  <span>{step.timestamp.slice(11, 19)}</span>
                </div>
              </div>

              {/* Message Content */}
              <p className="text-[#d0d6e0] leading-relaxed pl-6">{step.message}</p>

              {/* Tool Execution Details */}
              {step.tool_name && (
                <div className="mt-2.5 ml-6 p-2 bg-[#08090a] rounded-lg border border-white/[0.05] space-y-1 text-[11px] font-mono">
                  <div className="flex items-center justify-between text-[#8a8f98]">
                    <div className="flex items-center gap-1.5">
                      <TerminalIcon size={11} className="text-[#3F9C96]" />
                      <span className="text-[#6ec4be] font-medium">{step.tool_name}</span>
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
                <div className="mt-2 ml-6">
                  <button
                    onClick={() => toggleExpand(step.event_id)}
                    className="flex items-center gap-1.5 text-[10px] font-mono text-[#8a8f98] hover:text-[#f7f8f8] transition cursor-pointer"
                  >
                    {isExpanded ? <ChevronDownIcon size={11} /> : <ChevronRightIcon size={11} />}
                    <DatabaseIcon size={11} className="text-[#3F9C96]" />
                    <span>{isExpanded ? 'Hide Cypher Trace' : 'View Executed Cypher'}</span>
                  </button>

                  {isExpanded && (
                    <div className="mt-1.5 p-2.5 bg-[#050608] border border-white/[0.06] rounded-lg font-mono text-[10px] text-[#6ec4be] overflow-x-auto whitespace-pre-wrap leading-relaxed">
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
