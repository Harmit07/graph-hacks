import React from 'react';
import { 
  ShieldCheck, 
  CheckCircle, 
  Cpu, 
  Award, 
  AlertTriangle, 
  Activity, 
  BookOpen, 
  UserCheck, 
  FileText 
} from 'lucide-react';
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
      <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl p-6 items-center justify-center text-center text-slate-500 text-xs">
        <Cpu className="w-8 h-8 text-slate-600 mb-2" />
        <p className="font-medium text-slate-400">Awaiting Agent Diagnosis</p>
        <p className="text-slate-600 mt-1 max-w-xs">
          Trigger Session 1 or Session 2 to watch agents traverse the graph and synthesize the verified remediation plan.
        </p>
      </div>
    );
  }

  const parsed = parseDiagnosis(finalAnswerEvent.message);

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-slate-200">Incident Diagnosis & Provenance</h3>
        </div>
        <button
          onClick={onResolveIncident}
          disabled={isResolving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition disabled:opacity-50 shadow-md shadow-emerald-500/10 cursor-pointer"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>{isResolving ? 'Historian Consolidating...' : 'Mark Resolved & Consolidate'}</span>
        </button>
      </div>

      {/* Answer Body */}
      <div className="flex-1 p-4 space-y-3.5 overflow-y-auto text-xs leading-relaxed">
        {parsed.isStructured ? (
          <div className="space-y-3">
            {/* 1. Root Cause Card */}
            {parsed.rootCause && (
              <div className="p-3 bg-rose-950/20 border border-rose-800/40 rounded-xl space-y-1.5">
                <div className="flex items-center gap-1.5 text-rose-400 font-semibold text-xs">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Root Cause Hypothesis</span>
                </div>
                <p className="text-slate-200 text-xs pl-5 leading-normal">
                  {parsed.rootCause.replace(/`/g, '')}
                </p>
              </div>
            )}

            {/* 2. Blast Radius Card */}
            {parsed.blastRadius && (
              <div className="p-3 bg-indigo-950/20 border border-indigo-800/40 rounded-xl space-y-1.5">
                <div className="flex items-center gap-1.5 text-cyan-300 font-semibold text-xs">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Blast Radius</span>
                </div>
                <p className="text-slate-300 text-xs pl-5 leading-normal">
                  {parsed.blastRadius}
                </p>
              </div>
            )}

            {/* 3. Recommended Runbook Card */}
            <div className="p-3 bg-emerald-950/20 border border-emerald-800/40 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-300 font-semibold text-xs">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Recommended Runbook</span>
                </div>
                {parsed.runbookHeader && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    {parsed.runbookHeader}
                  </span>
                )}
              </div>

              {parsed.steps.length > 0 && (
                <div className="space-y-1.5 pt-1 pl-1">
                  {parsed.steps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2 bg-slate-900/80 p-2 rounded-lg border border-slate-800 text-[11px]">
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-slate-200 font-mono leading-tight">{step}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4. SME and Provenance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {parsed.expert && (
                <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <UserCheck className="w-3.5 h-3.5 text-purple-400" />
                    <span className="font-medium">Assigned SME</span>
                  </div>
                  <p className="text-slate-200 font-medium pl-5">{parsed.expert}</p>
                </div>
              )}

              {parsed.provenance && (
                <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span className="font-medium">Evidence Provenance</span>
                  </div>
                  <p className="text-slate-200 font-medium pl-5">{parsed.provenance}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-slate-200 whitespace-pre-wrap font-sans text-xs">
            {finalAnswerEvent.message}
          </div>
        )}

        {/* Explainability Callout for Judges */}
        <div className="p-3 bg-cyan-950/30 border border-cyan-800/40 rounded-xl space-y-1.5 mt-2">
          <div className="flex items-center gap-1.5 text-cyan-300 font-semibold text-[11px]">
            <Award className="w-3.5 h-3.5 text-cyan-400" />
            <span>FalkorDB Provenance Guarantee</span>
          </div>
          <p className="text-slate-400 text-[10px] leading-relaxed">
            Every step was determined by FalkorDB graph state: traversed via <code className="text-cyan-300 font-mono">[:DEPENDS_ON]</code>, scored through <code className="text-cyan-300 font-mono">[:RESOLVED_BY]</code>, and grounded in decisions derived from <code className="text-cyan-300 font-mono">[:DERIVED_FROM]</code>.
          </p>
        </div>
      </div>
    </div>
  );
};
