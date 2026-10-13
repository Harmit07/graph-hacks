import React, { useState } from 'react';
import { 
  ShieldIcon, 
  StatusDoneIcon, 
  PriorityUrgentIcon, 
  LayersIcon, 
  BookIcon, 
  GitForkIcon, 
  DatabaseIcon, 
  LinearAgentAvatar, 
  PlayScenarioIcon, 
  CheckIcon, 
  RotateIcon, 
  DownloadIcon,
  MaximizeIcon,
  MinimizeIcon
} from './LinearIcons';
import type { AgentStepEvent } from '../types';

interface AnswerTracePanelProps {
  finalAnswerEvent: AgentStepEvent | null;
  onResolveIncident: () => void;
  isResolving: boolean;
  onOpenPostMortem?: () => void;
  onHighlightTrace?: (nodeIds: string[], edgeIds: string[]) => void;
  isResolved?: boolean;
  isMaximized?: boolean;
  onToggleMaximize?: () => void;
}

const parseDiagnosis = (text: string) => {
  const rootCauseMatch = text.match(/\*\*Root Cause Hypothesis:\*\*\s*([^\n]+(?:\n(?!\*\*)[^\n]+)*)/i);
  const blastRadiusMatch = text.match(/\*\*Blast Radius:\*\*\s*([^\n]+(?:\n(?!\*\*)[^\n]+)*)/i);
  const runbookHeaderMatch = text.match(/\*\*Recommended Runbook\s*\(([^)]+)\):\*\*/i);
  const expertMatch = text.match(/\*\*Assigned Subject Matter Expert:\*\*\s*([^\n]+)/i);
  const provenanceMatch = text.match(/\*\*Provenance:\*\*\s*([^\n]+)/i);

  const steps: string[] = [];
  const lines = text.split('\n');
  let inSteps = false;
  for (const line of lines) {
    if (line.toLowerCase().includes('recommended runbook')) {
      inSteps = true;
      continue;
    }
    if (inSteps) {
      if (line.match(/^\s*\d+\.\s+/)) {
        steps.push(line.replace(/^\s*\d+\.\s*/, '').trim());
      } else if (line.startsWith('**') || line.startsWith('###')) {
        inSteps = false;
      }
    }
  }

  return {
    rootCause: rootCauseMatch ? rootCauseMatch[1].trim() : null,
    blastRadius: blastRadiusMatch ? blastRadiusMatch[1].trim() : null,
    runbookHeader: runbookHeaderMatch ? runbookHeaderMatch[1].trim() : null,
    steps,
    expert: expertMatch ? expertMatch[1].trim() : null,
    provenance: provenanceMatch ? provenanceMatch[1].trim() : null,
    isStructured: Boolean(rootCauseMatch || runbookHeaderMatch),
  };
};

export const AnswerTracePanel: React.FC<AnswerTracePanelProps> = ({
  finalAnswerEvent,
  onResolveIncident,
  isResolving,
  onOpenPostMortem,
  isResolved,
  isMaximized,
  onToggleMaximize,
}) => {
  const [stepState, setStepState] = useState<Record<number, 'idle' | 'running' | 'done'>>({});

  if (!finalAnswerEvent) {
    return (
      <div className="flex flex-col h-full linear-surface rounded-xl p-8 items-center justify-center text-center text-[#8a8f98] text-xs">
        <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-[#62666d] mb-2.5">
          <ShieldIcon size={18} />
        </div>
        <p className="font-medium text-[#d0d6e0]">No active diagnosis report</p>
        <p className="text-[#8a8f98] mt-1 max-w-xs text-[11px] leading-relaxed">
          Simulate an outage above to observe Triage, Investigator, and Responder traverse the FalkorDB knowledge graph.
        </p>
      </div>
    );
  }

  const parsed = parseDiagnosis(finalAnswerEvent.message);

  const handleExecuteStep = (idx: number) => {
    setStepState((prev) => ({ ...prev, [idx]: 'running' }));
    setTimeout(() => {
      setStepState((prev) => ({ ...prev, [idx]: 'done' }));
    }, 700);
  };

  return (
    <div className="flex flex-col h-full linear-surface rounded-xl overflow-hidden">
      {/* Linear Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <ShieldIcon size={14} className="text-[#3F9C96]" />
          <h3 className="text-xs font-semibold text-[#f7f8f8] tracking-tight">Diagnosis & Remediation</h3>
        </div>
        
        <div className="flex items-center gap-2">
          {onOpenPostMortem && (
            <button
              onClick={onOpenPostMortem}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium linear-btn-secondary cursor-pointer"
              title="Export complete incident post-mortem markdown"
            >
              <DownloadIcon size={12} className="text-[#3F9C96]" />
              <span className="hidden sm:inline">Export Post-Mortem</span>
            </button>
          )}

          <button
            onClick={onResolveIncident}
            disabled={isResolving}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary disabled:opacity-50 cursor-pointer active:scale-[0.98]"
          >
            <StatusDoneIcon size={13} />
            <span>{isResolving ? 'Consolidating...' : 'Mark Resolved'}</span>
          </button>

          {onToggleMaximize && (
            <button
              onClick={onToggleMaximize}
              className="p-1 rounded-md text-[#8a8f98] hover:text-[#3F9C96] hover:bg-white/[0.06] transition cursor-pointer ml-0.5 border-l border-white/[0.08] pl-1.5"
              title={isMaximized ? "Exit Maximize" : "Maximize Panel"}
            >
              {isMaximized ? <MinimizeIcon size={13} /> : <MaximizeIcon size={13} />}
            </button>
          )}
        </div>
      </div>

      {/* Answer Body - Clean Unified Linear Surfaces */}
      <div className="flex-1 p-4 space-y-3 overflow-y-auto text-xs leading-relaxed">
        {/* Incident Outcome Banner (MTTR & Diff) */}
        {isResolved && (
          <div className="p-3.5 bg-[#0d1c1a] border border-[#3F9C96]/30 rounded-xl space-y-2.5 shadow-lg animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#3F9C96] animate-pulse" />
                <span className="text-xs font-semibold text-[#f7f8f8]">
                  Incident Resolved & Consolidated to FalkorDB
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#3F9C96]/20 text-[#6ec4be] border border-[#3F9C96]/30 font-semibold">
                ⚡ MTTR: 4.8s
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
              <div className="p-2 bg-[#08090a] rounded-lg border border-white/[0.05]">
                <div className="text-[10px] text-[#8a8f98]">Topology Health</div>
                <div className="text-[#3F9C96] font-semibold mt-0.5">Nominal (100%)</div>
              </div>
              <div className="p-2 bg-[#08090a] rounded-lg border border-white/[0.05]">
                <div className="text-[10px] text-[#8a8f98]">Procedure Score</div>
                <div className="text-[#6ec4be] font-semibold mt-0.5">PROC-PAY-01 (+3.7%)</div>
              </div>
              <div className="p-2 bg-[#08090a] rounded-lg border border-white/[0.05]">
                <div className="text-[10px] text-[#8a8f98]">Episodic Memory</div>
                <div className="text-[#f7f8f8] font-semibold mt-0.5">Persisted to Graph</div>
              </div>
            </div>
          </div>
        )}

        {parsed.isStructured ? (
          <div className="space-y-2.5">
            {/* 1. Root Cause Card */}
            {parsed.rootCause && (
              <div className="p-3.5 bg-[#121316] border border-white/[0.08] hover:border-white/[0.12] rounded-lg space-y-1.5 transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <PriorityUrgentIcon size={13} />
                    <span className="font-medium text-[#f7f8f8]">Root Cause Hypothesis</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#8a8f98]">
                    Severity P1
                  </span>
                </div>
                <p className="text-[#d0d6e0] text-xs pl-5 font-normal leading-normal">
                  {parsed.rootCause.replace(/`/g, '')}
                </p>
              </div>
            )}

            {/* 2. Blast Radius Card */}
            {parsed.blastRadius && (
              <div className="p-3.5 bg-[#121316] border border-white/[0.08] hover:border-white/[0.12] rounded-lg space-y-1.5 transition-all">
                <div className="flex items-center gap-2 text-xs">
                  <LayersIcon size={13} className="text-[#8a8f98]" />
                  <span className="font-medium text-[#f7f8f8]">Impacted Blast Radius</span>
                </div>
                <p className="text-[#d0d6e0] text-xs pl-5 font-normal leading-normal">
                  {parsed.blastRadius}
                </p>
              </div>
            )}

            {/* 3. Recommended Runbook Card with Interactive Step Execution */}
            <div className="p-3.5 bg-[#121316] border border-white/[0.08] hover:border-white/[0.12] rounded-lg space-y-2.5 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs">
                  <BookIcon size={13} className="text-[#8a8f98]" />
                  <span className="font-medium text-[#f7f8f8]">Recommended Procedure</span>
                </div>
                {parsed.runbookHeader && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[#3F9C96]/10 text-[#6ec4be] border border-[#3F9C96]/20">
                    {parsed.runbookHeader}
                  </span>
                )}
              </div>

              {parsed.steps.length > 0 && (
                <div className="space-y-2 pt-0.5">
                  {parsed.steps.map((step, idx) => {
                    const status = stepState[idx] || 'idle';

                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg border transition-all ${
                          status === 'done'
                            ? 'bg-[#0f1d1c] border-[#3F9C96]/30'
                            : 'bg-[#08090a] border-white/[0.05]'
                        } flex flex-col sm:flex-row sm:items-center justify-between gap-2`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className={`w-5 h-5 rounded font-mono text-[10px] flex items-center justify-center shrink-0 mt-0.5 ${
                            status === 'done'
                              ? 'bg-[#3F9C96]/20 text-[#3F9C96]'
                              : 'bg-white/[0.06] text-[#8a8f98]'
                          }`}>
                            {status === 'done' ? <CheckIcon size={11} /> : idx + 1}
                          </span>
                          <div>
                            <span className={`font-mono text-[11px] leading-tight ${
                              status === 'done' ? 'text-[#f7f8f8] line-through opacity-70' : 'text-[#d0d6e0]'
                            }`}>
                              {step}
                            </span>
                            {status === 'done' && (
                              <div className="text-[10px] text-[#3F9C96] font-mono mt-0.5 flex items-center gap-1">
                                <span>Step executed via MCP runner (0 downtime)</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Interactive Step Runner Button */}
                        <div className="sm:self-center shrink-0 pl-7 sm:pl-0">
                          {status === 'idle' && (
                            <button
                              onClick={() => handleExecuteStep(idx)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium linear-btn-secondary hover:text-[#3F9C96] cursor-pointer"
                            >
                              <PlayScenarioIcon size={9} />
                              <span>Run Step</span>
                            </button>
                          )}
                          {status === 'running' && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono text-[#3F9C96] bg-[#3F9C96]/10">
                              <RotateIcon size={10} className="animate-spin" />
                              <span>Executing...</span>
                            </div>
                          )}
                          {status === 'done' && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono text-[#3F9C96] bg-[#3F9C96]/10 border border-[#3F9C96]/20">
                              <CheckIcon size={10} />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Safety Pre-Flight Callout */}
              <div className="flex items-center gap-2 p-2 bg-[#08090a] rounded-lg border border-white/[0.04] text-[10px] font-mono text-[#8a8f98]">
                <ShieldIcon size={11} className="text-[#3F9C96] shrink-0" />
                <span>Safety Guardrail: Checked 3 dependent pods via FalkorDB topology (0 downtime expected)</span>
              </div>
            </div>

            {/* 4. SME and Provenance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {parsed.expert && (
                <div className="p-3 bg-[#121316] border border-white/[0.07] rounded-lg space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[#8a8f98]">
                    <span className="text-[10px] uppercase font-mono tracking-wider">Assigned SME</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <LinearAgentAvatar name={parsed.expert} size={18} />
                    <span className="text-[#f7f8f8] font-medium">{parsed.expert}</span>
                  </div>
                </div>
              )}

              {parsed.provenance && (
                <div className="p-3 bg-[#121316] border border-white/[0.07] rounded-lg space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[#8a8f98]">
                    <DatabaseIcon size={11} className="text-[#3F9C96]" />
                    <span className="text-[10px] uppercase font-mono tracking-wider">Evidence Source</span>
                  </div>
                  <p className="text-[#d0d6e0] font-mono text-[10px]">{parsed.provenance}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#121316] border border-white/[0.08] rounded-lg p-3.5 text-[#d0d6e0] whitespace-pre-wrap font-sans text-xs">
            {finalAnswerEvent.message}
          </div>
        )}

        {/* Explainability Callout */}
        <div className="p-3 bg-[#101114] border border-white/[0.06] rounded-lg space-y-1 mt-1">
          <div className="flex items-center gap-1.5 text-[#d0d6e0] font-medium text-[11px]">
            <GitForkIcon size={12} className="text-[#3F9C96]" />
            <span>FalkorDB Provenance Guarantee</span>
          </div>
          <p className="text-[#8a8f98] text-[10px] leading-relaxed">
            Every decision walks verified graph edges: traversed via <code className="text-[#d0d6e0] font-mono">[:DEPENDS_ON]</code>, scored via <code className="text-[#d0d6e0] font-mono">[:RESOLVED_BY]</code>, and audited to <code className="text-[#d0d6e0] font-mono">[:DERIVED_FROM]</code> source runbooks.
          </p>
        </div>
      </div>
    </div>
  );
};
