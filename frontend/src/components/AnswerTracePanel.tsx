import React from 'react';
import { 
  ShieldIcon, 
  StatusDoneIcon, 
  PriorityUrgentIcon, 
  LayersIcon, 
  BookIcon, 
  GitForkIcon,
  DatabaseIcon,
  LinearAgentAvatar
} from './LinearIcons';
import type { AgentStepEvent } from '../types';

interface AnswerTracePanelProps {
  finalAnswerEvent: AgentStepEvent | null;
  onResolveIncident: () => void;
  isResolving: boolean;
  onHighlightTrace?: (nodeIds: string[], edgeIds: string[]) => void;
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
}) => {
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

  return (
    <div className="flex flex-col h-full linear-surface rounded-xl overflow-hidden">
      {/* Linear Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#101114] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <ShieldIcon size={14} className="text-[#8b95e8]" />
          <h3 className="text-xs font-semibold text-[#f7f8f8] tracking-tight">Diagnosis & Remediation</h3>
        </div>
        <button
          onClick={onResolveIncident}
          disabled={isResolving}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold linear-btn-primary disabled:opacity-50 cursor-pointer active:scale-[0.98]"
        >
          <StatusDoneIcon size={13} />
          <span>{isResolving ? 'Consolidating...' : 'Mark Resolved & Consolidate'}</span>
        </button>
      </div>

      {/* Answer Body - Clean Unified Linear Surfaces (No AI colored boxes) */}
      <div className="flex-1 p-4 space-y-3 overflow-y-auto text-xs leading-relaxed">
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

            {/* 3. Recommended Runbook Card */}
            <div className="p-3.5 bg-[#121316] border border-white/[0.08] hover:border-white/[0.12] rounded-lg space-y-2.5 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs">
                  <BookIcon size={13} className="text-[#8a8f98]" />
                  <span className="font-medium text-[#f7f8f8]">Recommended Procedure</span>
                </div>
                {parsed.runbookHeader && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-white/[0.06] text-[#f7f8f8] border border-white/[0.08]">
                    {parsed.runbookHeader}
                  </span>
                )}
              </div>

              {parsed.steps.length > 0 && (
                <div className="space-y-1.5 pt-0.5">
                  {parsed.steps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 bg-[#08090a] p-2.5 rounded-md border border-white/[0.05] text-[11px]">
                      <span className="w-4 h-4 rounded bg-white/[0.06] text-[#8a8f98] font-mono text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-[#d0d6e0] font-mono leading-tight">{step}</span>
                    </div>
                  ))}
                </div>
              )}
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
                    <DatabaseIcon size={11} className="text-[#8a8f98]" />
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
            <GitForkIcon size={12} className="text-[#5e6ad2]" />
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
